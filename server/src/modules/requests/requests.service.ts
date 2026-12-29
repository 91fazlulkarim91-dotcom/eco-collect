import mongoose, { type HydratedDocument } from "mongoose";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex, getListOptions } from "../../utils/list-query.js";
import { serializeRecord } from "../../utils/serialize.js";
import { Area, type AreaRecord } from "../areas/area.model.js";
import { AdministrativeLocation } from "../locations/location.model.js";
import { Category, type CategoryRecord } from "../categories/category.model.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import { createNotification } from "../notifications/notifications.service.js";
import { Payment } from "../payments/payment.model.js";
import { CollectionRequest, type RequestRecord, type RequestStatus } from "./request.model.js";
import type { RequestListInput } from "./requests.validation.js";
import type { UserRole } from "../users/user-role.js";

const requestSorts = [
  "createdAt",
  "requestedPickupAt",
  "requestNumber",
  "status",
  "totalPrice",
];

export function assertCategoryAvailable(
  category: Pick<CategoryRecord, "isActive" | "unitPrice"> | null,
): asserts category is Pick<CategoryRecord, "isActive" | "unitPrice"> {
  if (!category) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Waste category not found.");
  }
  if (!category.isActive) {
    throw new AppError(422, "CATEGORY_INACTIVE", "Inactive categories cannot be requested.");
  }
  if (!Number.isFinite(category.unitPrice) || category.unitPrice <= 0) {
    throw new AppError(409, "CATEGORY_UNPRICED", "The category is not currently priced.");
  }
}

export function assertAreaAvailable<T extends Pick<AreaRecord, "isActive">>(
  area: T | null,
): asserts area is T {
  if (!area || !area.isActive) {
    throw new AppError(422, "AREA_UNAVAILABLE", "The collection area is not available.");
  }
}

export function canTransitionRequest(
  role: UserRole,
  current: RequestStatus,
  next: RequestStatus,
): boolean {
  if (
    current === next ||
    current === "COMPLETED" ||
    current === "CANCELLED" ||
    current === "REJECTED"
  ) {
    return false;
  }
  if (role === "CUSTOMER") {
    return (
      ["REQUESTED", "APPROVED", "SCHEDULED", "PENDING"].includes(current) &&
      next === "CANCELLED"
    );
  }
  if (role === "ADMIN" && next === "CANCELLED") return true;
  return (
    (current === "ASSIGNED" && next === "ACCEPTED") ||
    (current === "SCHEDULED" && next === "ACCEPTED") ||
    (current === "ACCEPTED" && next === "IN_PROGRESS") ||
    (current === "SCHEDULED" && next === "IN_PROGRESS") ||
    (current === "IN_PROGRESS" && next === "COMPLETED")
  );
}

export function hasRecordedActualWeights(actualWeight: number | undefined): boolean {
  return actualWeight !== undefined && Number.isFinite(actualWeight) && actualWeight >= 0;
}

export function canAssignOperator(status: RequestStatus): boolean {
  return [
    "REQUESTED",
    "APPROVED",
    "SCHEDULED",
    "PENDING",
    "ASSIGNED",
    "ACCEPTED",
  ].includes(status);
}

export function canRejectRequest(status: RequestStatus): boolean {
  return status === "REQUESTED" || status === "PENDING";
}

export function buildRequestScope(
  userId: string,
  role: UserRole,
): Record<string, unknown> {
  if (role === "CUSTOMER") return { customerId: userId };
  if (role === "OPERATOR") return { assignedOperatorId: userId };
  return {};
}

export async function listRequests(
  userId: string,
  role: UserRole,
  input: RequestListInput,
) {
  const { page, limit, skip, sort } = getListOptions(
    input,
    requestSorts,
    "createdAt",
  );
  const filter: Record<string, unknown> = buildRequestScope(userId, role);
  if (input.status) filter.status = input.status;
  if (input.paymentStatus) {
    const paidRequests = await Payment.find({ status: input.paymentStatus })
      .select("requestId")
      .lean();
    filter._id = { $in: paidRequests.map((payment) => payment.requestId) };
  }
  if (input.areaId) filter.areaId = new mongoose.Types.ObjectId(input.areaId);
  if (input.categoryId) filter.categoryId = new mongoose.Types.ObjectId(input.categoryId);
  if (role === "ADMIN" && input.customerId) filter.customerId = input.customerId;
  if (input.from || input.to) {
    filter.createdAt = {
      ...(input.from ? { $gte: new Date(input.from) } : {}),
      ...(input.to ? { $lte: new Date(input.to) } : {}),
    };
  }
  if (input.q) {
    const search = new RegExp(escapeRegex(input.q), "i");
    filter.$or = [
      { requestNumber: search },
      { customerName: search },
      { customerId: search },
      { address: search },
      { "categorySnapshot.name": search },
    ];
  }

  const [rows, total] = await Promise.all([
    CollectionRequest.find(filter)
      .sort(sort as Record<string, 1 | -1>)
      .skip(skip)
      .limit(limit)
      .lean(),
    CollectionRequest.countDocuments(filter),
  ]);
  const paymentRecords = await Payment.find({
    requestId: { $in: rows.map((row) => row._id) },
  })
    .select("requestId status")
    .lean();
  const paymentStatuses = new Map(
    paymentRecords.flatMap((payment) =>
      payment.requestId ? [[payment.requestId.toString(), payment.status] as const] : [],
    ),
  );
  return {
    rows: rows.map((row) => ({
      ...row,
      paymentStatus: paymentStatuses.get(row._id.toString()) ?? null,
    })),
    total,
    page,
    limit,
  };
}

export async function getRequest(
  id: string,
  userId: string,
  role: UserRole,
) {
  const request = await CollectionRequest.findOne({
    _id: id,
    ...buildRequestScope(userId, role),
  }).lean();
  if (!request) {
    throw new AppError(404, "REQUEST_NOT_FOUND", "Collection request not found.");
  }
  const payment = await Payment.findOne({ requestId: request._id })
    .select("amount currency status method gatewayReference createdAt updatedAt")
    .lean();
  return {
    ...request,
    paymentStatus: payment?.status ?? null,
    payment: payment ? serializeRecord(payment) : null,
  };
}

export async function createRequest(
  auth: BetterAuthInstance,
  userId: string,
  input: {
    categoryId?: string | undefined;
    areaId: string;
    submissionKey?: string | undefined;
    divisionCode?: string | undefined;
    districtCode?: string | undefined;
    upazilaCode?: string | undefined;
    quantity?: number | undefined;
    items?: {
      categoryId: string;
      quantityKg: number;
      description?: string | undefined;
      imageUrl?: string | undefined;
    }[] | undefined;
    address: string;
    notes?: string | undefined;
    requestedPickupAt: string;
    timeSlot?: "09:00-12:00" | "12:00-15:00" | "15:00-18:00" | undefined;
  },
) {
  const customer = await (await auth.$context).internalAdapter.findUserById(userId);
  if (!customer || !("role" in customer) || customer.role !== "CUSTOMER") {
    throw new AppError(401, "UNAUTHENTICATED", "The customer account is no longer available.");
  }
  const customerName = customer.name;

  if (input.submissionKey) {
    const existing = await CollectionRequest.findOne({
      customerId: userId,
      submissionKey: input.submissionKey,
    }).lean();
    if (existing) return existing;
  }

  const session = await mongoose.startSession();
  let created: HydratedDocument<RequestRecord> | undefined;
  let submissionStage = "begin-transaction";

  try {
    await session.withTransaction(async () => {
      submissionStage = "validate-request-items-and-area";
      const requestedItems =
        input.items ??
        (input.categoryId && input.quantity !== undefined
          ? [{ categoryId: input.categoryId, quantityKg: input.quantity }]
          : []);
      if (!requestedItems.length) {
        throw new AppError(400, "REQUEST_ITEMS_REQUIRED", "At least one waste category is required.");
      }
      // MongoDB sessions are not safe for concurrent operations. Keep both reads
      // in the transaction, but issue them one at a time on the shared session.
      const categories = await Category.find({
        _id: { $in: requestedItems.map((item) => item.categoryId) },
      })
        .session(session)
        .lean();
      const area = await Area.findById(input.areaId).session(session).lean();
      const categoryById = new Map(
        categories.map((category) => [category._id.toString(), category]),
      );
      const items = requestedItems.map((item) => {
        const category = categoryById.get(item.categoryId);
        if (!category) {
          throw new AppError(404, "CATEGORY_NOT_FOUND", "Waste category not found.");
        }
        assertCategoryAvailable(category);
        const estimatedFee =
          Math.round(item.quantityKg * category.unitPrice * 100) / 100;
        return {
          categoryId: category._id,
          categorySnapshot: {
            name: category.name,
            unit: "KG" as const,
            unitPrice: category.unitPrice,
          },
          quantityKg: item.quantityKg,
          estimatedFee,
          ...(item.description ? { description: item.description } : {}),
          ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
        };
      });
      const firstItem = items[0];
      if (!firstItem) {
        throw new AppError(400, "REQUEST_ITEMS_REQUIRED", "At least one waste category is required.");
      }
      assertAreaAvailable(area);
      if (input.divisionCode && input.districtCode) {
        const district = await AdministrativeLocation.findOne({
          level: "district",
          code: input.districtCode.toUpperCase(),
          parentCode: input.divisionCode.toUpperCase(),
        }).session(session).lean();
        if (!district) {
          throw new AppError(422, "LOCATION_MISMATCH", "The selected district does not belong to the selected division.");
        }
        const areaDistrictMatches = area.districtCode
          ? area.districtCode === district.code
          : area.district.toLocaleLowerCase() === district.name.toLocaleLowerCase() || area.district === district.nameBn;
        if (!areaDistrictMatches || (input.upazilaCode && area.upazilaCode !== input.upazilaCode.toUpperCase())) {
          throw new AppError(422, "AREA_LOCATION_MISMATCH", "The selected service area does not belong to the selected location.");
        }
        if (area.divisionCode && area.divisionCode !== input.divisionCode.toUpperCase()) {
          throw new AppError(422, "AREA_LOCATION_MISMATCH", "The selected service area does not belong to the selected division.");
        }
      }

      const quantity = items.reduce((total, item) => total + item.quantityKg, 0);
      const totalPrice = Math.round(
        items.reduce((total, item) => total + item.estimatedFee, 0) * 100,
      ) / 100;
      submissionStage = "create-pickup-request";
      const [request] = await CollectionRequest.create(
        [
          {
            customerId: userId,
            customerName,
            ...(input.submissionKey ? { submissionKey: input.submissionKey } : {}),
            categoryId: firstItem.categoryId,
            areaId: area._id,
            categorySnapshot: firstItem.categorySnapshot,
            items,
            quantity,
            totalPrice,
            status: "REQUESTED",
            address: input.address,
            ...(input.notes ? { notes: input.notes } : {}),
            requestedPickupAt: new Date(input.requestedPickupAt),
            ...(input.timeSlot ? { timeSlot: input.timeSlot } : {}),
            areaSnapshot: {
              name: area.name,
              ...(area.nameBn || area.upazilaNameBn ? { nameBn: area.nameBn ?? area.upazilaNameBn } : {}),
              city: area.city,
              district: area.district,
              ...(area.districtBn ? { districtBn: area.districtBn } : {}),
              ...(area.division ? { division: area.division } : {}),
              ...(area.upazila ? { upazila: area.upazila } : {}),
              ...(area.upazilaNameBn ? { upazilaNameBn: area.upazilaNameBn } : {}),
            },
            statusHistory: [{ status: "REQUESTED", actorId: userId, changedAt: new Date() }],
          },
        ],
        { session },
      );
      if (!request) {
        throw new AppError(500, "REQUEST_CREATE_FAILED", "The collection request could not be created.");
      }
      created = request;

      submissionStage = "create-unpaid-invoice";
      await Payment.create(
        [
          {
            requestId: request._id,
            customerId: userId,
            amount: totalPrice,
            currency: "BDT",
            status: "UNPAID",
            statusHistory: [{ status: "UNPAID", actorId: userId, changedAt: new Date() }],
          },
        ],
        { session },
      );
      submissionStage = "create-request-notification";
      await createNotification({
        userId,
        type: "REQUEST",
        title: "Collection request received",
        message: `Your collection request ${request.requestNumber} has been submitted.`,
        resourceId: request.id,
        session,
      });
    });
  } catch (error) {
    if (input.submissionKey && isDuplicateKeyError(error)) {
      const existing = await CollectionRequest.findOne({
        customerId: userId,
        submissionKey: input.submissionKey,
      }).lean();
      if (existing) return existing;
    }
    console.error("Pickup request submission failed", {
      stage: submissionStage,
      customerId: userId,
      submissionKey: input.submissionKey,
      error,
    });
    throw error;
  } finally {
    await session.endSession();
  }

  if (!created) {
    throw new AppError(500, "REQUEST_CREATE_FAILED", "The collection request could not be created.");
  }
  return created.toObject();
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

export async function assignRequest(
  auth: BetterAuthInstance,
  requestId: string,
  operatorId: string,
  adminId: string,
) {
  const operator = await (await auth.$context).internalAdapter.findUserById(operatorId);
  if (
    !operator ||
    !("role" in operator) ||
    operator.role !== "OPERATOR" ||
    ("isActive" in operator && operator.isActive === false)
  ) {
    throw new AppError(404, "OPERATOR_NOT_FOUND", "Operator not found.");
  }
  const request = await CollectionRequest.findById(requestId);
  if (!request) {
    throw new AppError(404, "REQUEST_NOT_FOUND", "Collection request not found.");
  }
  if (!canAssignOperator(request.status)) {
    throw new AppError(
      409,
      "COLLECTION_ALREADY_STARTED",
      "Operators can only be assigned before collection starts.",
    );
  }

  const previousOperatorId = request.assignedOperatorId;
  const isReassignment =
    Boolean(previousOperatorId) && previousOperatorId !== operatorId;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const changedAt = new Date();
      request.assignedOperatorId = operatorId;
      request.status =
        request.status === "REQUESTED" ||
        request.status === "APPROVED" ||
        request.status === "SCHEDULED"
          ? "SCHEDULED"
          : "ASSIGNED";
      request.statusHistory.push({
        status: request.status,
        actorId: adminId,
        changedAt,
        note: isReassignment
          ? "Reassigned by administrator."
          : "Approved and assigned by administrator.",
      });
      await request.save({ session });
      if (previousOperatorId && previousOperatorId !== operatorId) {
        await createNotification({
          userId: previousOperatorId,
          type: "REQUEST",
          title: "Collection request reassigned",
          message: `Request ${request.requestNumber} has been reassigned to another operator.`,
          resourceId: request.id,
          session,
        });
      }
      await createNotification({
        userId: operatorId,
        type: "REQUEST",
        title: "Collection request assigned",
        message: `Request ${request.requestNumber} has been assigned to you.`,
        resourceId: request.id,
        session,
      });
      await createNotification({
        userId: request.customerId,
        type: "REQUEST",
        title: isReassignment ? "Operator reassigned" : "Operator assigned",
        message: isReassignment
          ? "Your collection request has been reassigned to an operator."
          : "An operator has been assigned to your collection request.",
        resourceId: request.id,
        session,
      });
    });
  } finally {
    await session.endSession();
  }
  return request.toObject();
}

export async function recordActualWeights(
  requestId: string,
  operatorId: string,
  input: { categoryId: string; quantityKg: number }[],
) {
  const request = await CollectionRequest.findOne({
    _id: requestId,
    assignedOperatorId: operatorId,
  });
  if (!request) {
    throw new AppError(404, "REQUEST_NOT_FOUND", "Assigned collection request not found.");
  }
  if (request.status !== "IN_PROGRESS") {
    throw new AppError(409, "COLLECTION_NOT_IN_PROGRESS", "Actual weights can only be recorded while collection is in progress.");
  }

  const categories = request.items?.length
    ? request.items.map((item) => ({
        id: item.categoryId.toString(),
        name: item.categorySnapshot.name,
      }))
    : [{ id: request.categoryId.toString(), name: request.categorySnapshot.name }];
  const submittedById = new Map(input.map((item) => [item.categoryId, item.quantityKg]));
  if (
    submittedById.size !== categories.length ||
    categories.some((category) => !submittedById.has(category.id))
  ) {
    throw new AppError(422, "ACTUAL_CATEGORY_MISMATCH", "Record an actual weight for each requested category only.");
  }

  request.actualItems = categories.map((category) => ({
    categoryId: new mongoose.Types.ObjectId(category.id),
    categoryName: category.name,
    quantityKg: submittedById.get(category.id)!,
  }));
  request.actualWeight = Math.round(
    request.actualItems.reduce((total, item) => total + item.quantityKg, 0) * 100,
  ) / 100;
  await request.save();
  return request.toObject();
}

async function voidPendingPayment(
  request: HydratedDocument<RequestRecord>,
  actorId: string,
  session: mongoose.ClientSession,
) {
  const pendingPayment = await Payment.findOne({
    requestId: request._id,
    status: { $in: ["PENDING", "UNPAID"] },
  }).session(session);
  if (!pendingPayment) return;

  pendingPayment.status = "CANCELLED";
  pendingPayment.statusHistory.push({
    status: "CANCELLED",
    actorId,
    changedAt: new Date(),
  });
  await pendingPayment.save({ session });
  await createNotification({
    userId: request.customerId,
    type: "PAYMENT",
    title: "Payment invoice cancelled",
    message: "The pending invoice for your cancelled request was voided.",
    resourceId: pendingPayment.id,
    session,
  });
}

export async function rejectRequest(
  requestId: string,
  adminId: string,
  reason: string,
) {
  const request = await CollectionRequest.findById(requestId);
  if (!request) {
    throw new AppError(404, "REQUEST_NOT_FOUND", "Collection request not found.");
  }
  if (!canRejectRequest(request.status)) {
    throw new AppError(
      409,
      "REQUEST_CANNOT_BE_REJECTED",
      "Only pending requests can be rejected.",
    );
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      request.status = "REJECTED";
      request.rejectionReason = reason;
      request.statusHistory.push({
        status: "REJECTED",
        actorId: adminId,
        note: reason,
        changedAt: new Date(),
      });
      await request.save({ session });
      await voidPendingPayment(request, adminId, session);
      await createNotification({
        userId: request.customerId,
        type: "REQUEST",
        title: "Collection request rejected",
        message: `Your request ${request.requestNumber} was rejected: ${reason}`,
        resourceId: request.id,
        session,
      });
    });
  } finally {
    await session.endSession();
  }
  return request.toObject();
}

export async function changeRequestStatus(
  requestId: string,
  userId: string,
  role: UserRole,
  nextStatus: RequestStatus,
  note?: string,
) {
  const request = await CollectionRequest.findOne({
    _id: requestId,
    ...buildRequestScope(userId, role),
  });
  if (!request) {
    throw new AppError(404, "REQUEST_NOT_FOUND", "Collection request not found.");
  }
  if (!canTransitionRequest(role, request.status, nextStatus)) {
    throw new AppError(409, "INVALID_STATUS_TRANSITION", "This status change is not allowed.");
  }
  if (nextStatus === "COMPLETED" && !hasRecordedActualWeights(request.actualWeight)) {
    throw new AppError(409, "ACTUAL_WEIGHTS_REQUIRED", "Record the actual collected waste weights before completing this request.");
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      request.status = nextStatus;
      request.statusHistory.push({
        status: nextStatus,
        actorId: userId,
        changedAt: new Date(),
        ...(note ? { note } : {}),
      });
      await request.save({ session });
      if (nextStatus === "CANCELLED") {
        await voidPendingPayment(request, userId, session);
      }
      await createNotification({
        userId: request.customerId,
        type: "REQUEST",
        title: `Request ${nextStatus.toLowerCase().replaceAll("_", " ")}`,
        message: note ?? `Your collection request status is now ${nextStatus}.`,
        resourceId: request.id,
        session,
      });
    });
  } finally {
    await session.endSession();
  }
  return request.toObject();
}
