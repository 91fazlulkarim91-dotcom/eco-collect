import mongoose from "mongoose";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex, getListOptions } from "../../utils/list-query.js";
import type { UserRole } from "../users/user-role.js";
import { createNotification } from "../notifications/notifications.service.js";
import { CollectionRequest } from "../requests/request.model.js";
import { Payment, type PaymentStatus } from "./payment.model.js";
import type { PaymentListInput } from "./payments.validation.js";

export function canTransitionPayment(
  current: PaymentStatus,
  next: PaymentStatus,
): boolean {
  return (
    (["PENDING", "UNPAID"].includes(current) &&
      (next === "PAID" || next === "FAILED" || next === "CANCELLED")) ||
    (current === "PAID" && next === "REFUNDED")
  );
}

export async function listPayments(
  userId: string,
  role: UserRole,
  input: PaymentListInput,
) {
  const { page, limit, skip, sort } = getListOptions(
    input,
    ["createdAt", "amount", "status"],
    "createdAt",
  );
  const filter: Record<string, unknown> =
    role === "ADMIN" ? {} : { customerId: userId };
  if (input.status) filter.status = input.status;
  if (input.method) filter.method = input.method;
  if (input.from || input.to) {
    filter.createdAt = {
      ...(input.from ? { $gte: new Date(input.from) } : {}),
      ...(input.to ? { $lte: new Date(input.to) } : {}),
    };
  }
  if (input.q) {
    const search = new RegExp(escapeRegex(input.q), "i");
    filter.$or = [{ gatewayReference: search }, { customerId: search }];
  }
  const [rows, total] = await Promise.all([
    Payment.find(filter)
      .sort(sort as Record<string, 1 | -1>)
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter),
  ]);
  return { rows, total, page, limit };
}

export async function getPayment(
  paymentId: string,
  userId: string,
  role: UserRole,
) {
  const filter: Record<string, unknown> = { _id: paymentId };
  if (role !== "ADMIN") filter.customerId = userId;
  const payment = await Payment.findOne(filter).lean();
  if (!payment) {
    throw new AppError(404, "PAYMENT_NOT_FOUND", "Payment record not found.");
  }
  return payment;
}

export async function updatePaymentStatus(
  paymentId: string,
  adminId: string,
  input: {
    status: PaymentStatus;
    method?: "CASH" | "CARD" | "SSL_COMMERZ" | undefined;
    gatewayReference?: string | undefined;
  },
) {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new AppError(404, "PAYMENT_NOT_FOUND", "Payment record not found.");
  }
  if (!canTransitionPayment(payment.status, input.status)) {
    throw new AppError(409, "INVALID_PAYMENT_TRANSITION", "This payment status change is not allowed.");
  }
  if (input.status === "CANCELLED") {
    const request = await CollectionRequest.findById(payment.requestId).lean();
    if (request?.status !== "CANCELLED") {
      throw new AppError(
        409,
        "REQUEST_NOT_CANCELLED",
        "A payment invoice can only be cancelled with its collection request.",
      );
    }
  }
  if (input.status === "PAID" && !input.method && !payment.method) {
    throw new AppError(400, "PAYMENT_METHOD_REQUIRED", "A payment method is required to mark payment as paid.");
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      payment.status = input.status;
      if (input.method) payment.method = input.method;
      if (input.gatewayReference) payment.gatewayReference = input.gatewayReference;
      payment.statusHistory.push({
        status: input.status,
        actorId: adminId,
        changedAt: new Date(),
      });
      await payment.save({ session });
      await createNotification({
        userId: payment.customerId,
        type: "PAYMENT",
        title: `Payment ${input.status.toLowerCase()}`,
        message: `Your payment record is now ${input.status}.`,
        resourceId: payment.id,
        session,
      });
    });
  } finally {
    await session.endSession();
  }
  return payment.toObject();
}
