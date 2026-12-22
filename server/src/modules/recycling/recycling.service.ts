import mongoose, { type HydratedDocument } from "mongoose";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex, getListOptions } from "../../utils/list-query.js";
import { createNotification } from "../notifications/notifications.service.js";
import { CollectionRequest } from "../requests/request.model.js";
import type { UserRole } from "../users/user-role.js";
import {
  RecyclingRecordModel,
  type RecyclingRecord,
} from "./recycling.model.js";
import type { RecyclingListInput } from "./recycling.validation.js";

const recyclingSorts = ["recordedAt", "material", "recycledQuantityKg", "co2SavedKg"];

function recyclingScope(userId: string, role: UserRole) {
  if (role === "CUSTOMER") return { customerId: userId };
  if (role === "OPERATOR") return { operatorId: userId };
  return {};
}

export async function listRecyclingRecords(
  userId: string,
  role: UserRole,
  input: RecyclingListInput,
) {
  const { page, limit, skip, sort } = getListOptions(
    input,
    recyclingSorts,
    "recordedAt",
  );
  const filter: Record<string, unknown> = recyclingScope(userId, role);
  if (input.requestId) {
    filter.requestId = new mongoose.Types.ObjectId(input.requestId);
  }
  if (input.from || input.to) {
    filter.recordedAt = {
      ...(input.from ? { $gte: new Date(input.from) } : {}),
      ...(input.to ? { $lte: new Date(input.to) } : {}),
    };
  }
  if (input.q) filter.material = new RegExp(escapeRegex(input.q), "i");

  const [rows, total] = await Promise.all([
    RecyclingRecordModel.find(filter)
      .sort(sort as Record<string, 1 | -1>)
      .skip(skip)
      .limit(limit)
      .lean(),
    RecyclingRecordModel.countDocuments(filter),
  ]);
  return { rows, total, page, limit };
}

export async function getRecyclingRecord(
  id: string,
  userId: string,
  role: UserRole,
) {
  const record = await RecyclingRecordModel.findOne({
    _id: id,
    ...recyclingScope(userId, role),
  }).lean();
  if (!record) {
    throw new AppError(404, "RECYCLING_RECORD_NOT_FOUND", "Recycling record not found.");
  }
  return record;
}

export async function createRecyclingRecord(
  userId: string,
  role: UserRole,
  input: {
    requestId: string;
    material: string;
    recycledQuantityKg: number;
    co2SavedKg: number;
    notes?: string | undefined;
  },
): Promise<HydratedDocument<RecyclingRecord>> {
  const request = await CollectionRequest.findById(input.requestId).lean();
  if (!request) {
    throw new AppError(404, "REQUEST_NOT_FOUND", "Collection request not found.");
  }
  if (role === "OPERATOR" && request.assignedOperatorId !== userId) {
    throw new AppError(404, "REQUEST_NOT_FOUND", "Collection request not found.");
  }
  if (request.status !== "COMPLETED") {
    throw new AppError(409, "REQUEST_NOT_COMPLETED", "Recycling can only be recorded for completed requests.");
  }
  if (input.recycledQuantityKg > request.quantity) {
    throw new AppError(400, "INVALID_RECYCLED_QUANTITY", "Recycled quantity cannot exceed the requested weight.");
  }

  const session = await mongoose.startSession();
  let created: HydratedDocument<RecyclingRecord> | undefined;
  try {
    await session.withTransaction(async () => {
      const [record] = await RecyclingRecordModel.create(
        [
          {
            requestId: request._id,
            customerId: request.customerId,
            ...(request.assignedOperatorId
              ? { operatorId: request.assignedOperatorId }
              : {}),
            material: input.material,
            recycledQuantityKg: input.recycledQuantityKg,
            co2SavedKg: input.co2SavedKg,
            recordedBy: userId,
            ...(input.notes ? { notes: input.notes } : {}),
          },
        ],
        { session },
      );
      if (!record) {
        throw new AppError(500, "RECYCLING_CREATE_FAILED", "The recycling record could not be created.");
      }
      created = record;
      await createNotification({
        userId: request.customerId,
        type: "RECYCLING",
        title: "Recycling impact recorded",
        message: `${input.recycledQuantityKg} kg of ${input.material} was recorded for recycling.`,
        resourceId: record.id,
        session,
      });
    });
  } finally {
    await session.endSession();
  }
  if (!created) {
    throw new AppError(500, "RECYCLING_CREATE_FAILED", "The recycling record could not be created.");
  }
  return created;
}
