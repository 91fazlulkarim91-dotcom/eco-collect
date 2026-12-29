import mongoose from "mongoose";
import type Stripe from "stripe";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex, getListOptions } from "../../utils/list-query.js";
import { serializeRecord } from "../../utils/serialize.js";
import type { UserRole } from "../users/user-role.js";
import { createNotification } from "../notifications/notifications.service.js";
import { CollectionRequest } from "../requests/request.model.js";
import {
  Payment,
  type PaymentMethod,
  type PaymentStatus,
} from "./payment.model.js";
import type { PaymentListInput } from "./payments.validation.js";

const eligibleSubscriptionStatuses = new Set<string>(["active", "trialing"]);

export function isEligibleSubscriptionStatus(status: string): boolean {
  return eligibleSubscriptionStatuses.has(status);
}

export interface StripeCheckoutVerificationInput {
  id: string;
  status: string | null;
  mode: string;
  payment_status: string;
  client_reference_id?: string | null;
  metadata?: Record<string, string> | null;
}

export interface StripeSubscriptionItemInput {
  price?: { id?: string | null } | null;
  quantity?: number | null;
}

export interface StripeSubscriptionVerificationInput {
  id: string;
  status: string;
  metadata?: Record<string, string> | null;
  items?: { data?: StripeSubscriptionItemInput[] } | null;
}

/**
 * Verifies that a Stripe subscription's price ID matches the server-side
 * allowlist (when STRIPE_PRICE_ID_* env vars are configured) and quantity === 1.
 */
export function assertAllowedSubscriptionPrice(
  subscription: StripeSubscriptionVerificationInput,
  allowedPriceIds: string[],
): void {
  const normalizedAllowlist = allowedPriceIds.filter(
    (priceId) => typeof priceId === "string" && priceId.startsWith("price_"),
  );
  if (normalizedAllowlist.length === 0) {
    return;
  }

  const items = subscription.items?.data ?? [];
  if (items.length !== 1) {
    throw new AppError(
      400,
      "INVALID_SUBSCRIPTION_ITEMS",
      "Subscription must contain exactly one plan item.",
    );
  }

  const item = items[0]!;
  const priceId = item.price?.id ?? undefined;
  if (!priceId || !normalizedAllowlist.includes(priceId)) {
    throw new AppError(
      403,
      "UNRECOGNIZED_SUBSCRIPTION_PRICE",
      "Subscription price is not an authorized Premium plan.",
    );
  }

  if (item.quantity !== undefined && item.quantity !== null && item.quantity !== 1) {
    throw new AppError(
      400,
      "INVALID_SUBSCRIPTION_QUANTITY",
      "Subscription quantity must be 1.",
    );
  }
}

export function validateStripeCheckoutSessionForUser(
  checkoutSession: StripeCheckoutVerificationInput,
  subscription: StripeSubscriptionVerificationInput | null,
  authenticatedUserId: string,
): void {
  if (checkoutSession.status === "expired") {
    throw new AppError(
      400,
      "CHECKOUT_SESSION_EXPIRED",
      "This Stripe Checkout session has expired.",
    );
  }

  if (checkoutSession.mode !== "subscription") {
    throw new AppError(
      400,
      "INVALID_CHECKOUT_MODE",
      "This checkout session is not a subscription payment.",
    );
  }

  const metadataUserId = checkoutSession.metadata?.userId;
  if (!metadataUserId || metadataUserId !== authenticatedUserId) {
    throw new AppError(
      403,
      "PAYMENT_OWNERSHIP_MISMATCH",
      "This checkout session does not belong to the authenticated user.",
    );
  }

  if (
    checkoutSession.client_reference_id &&
    checkoutSession.client_reference_id !== authenticatedUserId
  ) {
    throw new AppError(
      403,
      "PAYMENT_OWNERSHIP_MISMATCH",
      "This checkout session does not belong to the authenticated user.",
    );
  }

  if (checkoutSession.status !== "complete") {
    throw new AppError(
      400,
      "CHECKOUT_NOT_COMPLETE",
      "This Stripe Checkout session has not been completed yet.",
    );
  }

  if (checkoutSession.payment_status !== "paid") {
    throw new AppError(
      400,
      "PAYMENT_NOT_PAID",
      "This checkout session has not been paid.",
    );
  }

  if (!subscription) {
    throw new AppError(
      400,
      "SUBSCRIPTION_NOT_FOUND",
      "No subscription was found on this checkout session.",
    );
  }

  if (
    subscription.metadata?.userId &&
    subscription.metadata.userId !== authenticatedUserId
  ) {
    throw new AppError(
      403,
      "SUBSCRIPTION_OWNERSHIP_MISMATCH",
      "This subscription does not belong to the authenticated user.",
    );
  }

  if (!isEligibleSubscriptionStatus(subscription.status)) {
    throw new AppError(
      409,
      "SUBSCRIPTION_NOT_ACTIVE",
      `Subscription status "${subscription.status}" is not eligible for Premium access.`,
    );
  }
}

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

export async function createRequestCheckout(
  userId: string,
  requestId: string,
) {
  const request = await CollectionRequest.findOne({
    _id: requestId,
    customerId: userId,
  }).lean();
  if (!request) {
    throw new AppError(404, "REQUEST_NOT_FOUND", "Collection request not found.");
  }
  const payment = await Payment.findOne({ requestId: request._id });
  if (!payment) {
    throw new AppError(404, "PAYMENT_NOT_FOUND", "Payment invoice not found.");
  }
  if (payment.status === "PAID") {
    throw new AppError(409, "PAYMENT_ALREADY_PAID", "This request has already been paid.");
  }
  if (payment.status === "CANCELLED") {
    throw new AppError(409, "PAYMENT_CANCELLED", "This payment invoice was cancelled.");
  }

  let stripeClient: Stripe;
  try {
    const stripeModule = await import("../../config/stripe.js");
    stripeClient = stripeModule.stripe;
  } catch (error) {
    console.error("Stripe configuration error:", error);
    throw new AppError(503, "STRIPE_NOT_CONFIGURED", "Stripe checkout is not configured.");
  }

  if (payment.status === "PENDING" && payment.sessionId) {
    try {
      const existingSession = await stripeClient.checkout.sessions.retrieve(payment.sessionId);
      if (existingSession.status === "open" && existingSession.url) {
        return { sessionId: existingSession.id, url: existingSession.url };
      }
    } catch (error) {
      if (getStripeErrorType(error) !== "StripeInvalidRequestError") throw error;
    }
  }

  const amount = request.totalPrice;
  const unitAmount = Math.round(amount * 100);
  if (!Number.isFinite(unitAmount) || unitAmount <= 0) {
    throw new AppError(400, "INVALID_PAYMENT_AMOUNT", "The request payment amount is invalid.");
  }

  const session = await stripeClient.checkout.sessions.create({
    mode: "payment",
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "bdt",
        unit_amount: unitAmount,
        product_data: {
          name: `EcoCollect request ${request.requestNumber}`,
          description: "Waste collection request payment",
        },
      },
    }],
    client_reference_id: userId,
    metadata: {
      requestId: request._id.toString(),
      customerId: userId,
      paymentId: payment.id,
      paymentType: "REQUEST",
    },
    payment_intent_data: {
      metadata: {
        requestId: request._id.toString(),
        customerId: userId,
        paymentId: payment.id,
        paymentType: "REQUEST",
      },
    },
    success_url: `${env.clientOrigin}/dashboard/requests/${request._id.toString()}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.clientOrigin}/dashboard/requests/${request._id.toString()}?payment=cancelled`,
  });
  if (!session.url) {
    throw new AppError(500, "CHECKOUT_SESSION_URL_MISSING", "Stripe did not return a checkout URL.");
  }

  payment.status = "PENDING";
  payment.statusHistory.push({
    status: "PENDING",
    actorId: userId,
    changedAt: new Date(),
  });
  payment.amount = amount;
  payment.currency = "BDT";
  payment.method = "STRIPE";
  payment.sessionId = session.id;
  payment.gatewayReference = session.id;
  payment.paymentStatus = "unpaid";
  await payment.save();
  return { sessionId: session.id, url: session.url };
}

export async function updatePaymentStatus(
  paymentId: string,
  adminId: string,
  input: {
    status: PaymentStatus;
    method?: PaymentMethod | undefined;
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

function getStripeErrorType(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "type" in error) {
    return typeof error.type === "string" ? error.type : undefined;
  }
  return undefined;
}

function getSubscriptionPeriodEndIso(subscription: Stripe.Subscription): string | null {
  const firstItem = subscription.items.data[0];
  const itemPeriodEnd =
    firstItem && "current_period_end" in firstItem
      ? firstItem.current_period_end
      : undefined;
  const rootPeriodEnd =
    "current_period_end" in subscription
      ? subscription.current_period_end
      : undefined;
  const periodEndUnix =
    typeof itemPeriodEnd === "number"
      ? itemPeriodEnd
      : typeof rootPeriodEnd === "number"
        ? rootPeriodEnd
        : null;
  return periodEndUnix !== null ? new Date(periodEndUnix * 1000).toISOString() : null;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function buildUserFilter(userId: string): Record<string, unknown> {
  if (mongoose.Types.ObjectId.isValid(userId)) {
    return {
      $or: [
        { _id: new mongoose.Types.ObjectId(userId) },
        { _id: userId },
        { id: userId },
      ],
    };
  }
  return { $or: [{ _id: userId }, { id: userId }] };
}

export async function verifyStripePayment(userId: string, sessionId: string) {
  const database = mongoose.connection.db;
  if (!database) {
    throw new AppError(
      503,
      "DATABASE_UNAVAILABLE",
      "Database connection is not ready.",
    );
  }

  let stripeClient: Stripe;
  try {
    const stripeModule = await import("../../config/stripe.js");
    stripeClient = stripeModule.stripe;
  } catch (error) {
    console.error("Stripe configuration error:", error);
    throw new AppError(
      503,
      "STRIPE_NOT_CONFIGURED",
      "Stripe payment verification is not configured on the server.",
    );
  }

  let checkoutSession: Stripe.Checkout.Session;
  try {
    checkoutSession = await stripeClient.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription", "payment_intent"],
    });
  } catch (error) {
    if (getStripeErrorType(error) === "StripeInvalidRequestError") {
      throw new AppError(
        404,
        "CHECKOUT_SESSION_NOT_FOUND",
        "The provided Stripe Checkout session could not be found.",
      );
    }
    throw error;
  }

  let subscription: Stripe.Subscription | null = null;
  if (checkoutSession.subscription) {
    if (typeof checkoutSession.subscription === "string") {
      subscription = await stripeClient.subscriptions.retrieve(
        checkoutSession.subscription,
      );
    } else {
      subscription = checkoutSession.subscription;
    }
  }

  validateStripeCheckoutSessionForUser(checkoutSession, subscription, userId);

  const verifiedSubscription = subscription!;
  assertAllowedSubscriptionPrice(verifiedSubscription, [
    ...(env.stripePriceIdMonthly ? [env.stripePriceIdMonthly] : []),
    ...(env.stripePriceIdYearly ? [env.stripePriceIdYearly] : []),
  ]);
  const paymentIntentId =
    typeof checkoutSession.payment_intent === "string"
      ? checkoutSession.payment_intent
      : checkoutSession.payment_intent?.id;
  const invoiceId =
    typeof checkoutSession.invoice === "string"
      ? checkoutSession.invoice
      : checkoutSession.invoice?.id;
  const duplicateOrFilters: Record<string, unknown>[] = [
    { sessionId: checkoutSession.id },
  ];
  if (invoiceId) duplicateOrFilters.push({ invoiceId });
  if (paymentIntentId) duplicateOrFilters.push({ paymentIntent: paymentIntentId });

  const customerEmail =
    checkoutSession.customer_details?.email ??
    checkoutSession.customer_email ??
    undefined;
  const amountTotal = checkoutSession.amount_total ?? 0;
  const currency = (checkoutSession.currency ?? "USD").toUpperCase();
  const usersCollection = database.collection("user");
  const userFilter = buildUserFilter(userId);
  const now = new Date();

  let savedPayment: Record<string, unknown> | null = null;
  let alreadyVerified = false;
  let premiumSince = now;

  const dbSession = await mongoose.startSession();
  try {
    await dbSession.withTransaction(async () => {
      const existingUser = await usersCollection.findOne(userFilter, {
        session: dbSession,
      });
      if (!existingUser) {
        throw new AppError(404, "USER_NOT_FOUND", "User account not found.");
      }

      // Defense-in-depth: ensure this Stripe subscription is not already bound to another user.
      const boundUser = await usersCollection.findOne(
        { subscriptionId: verifiedSubscription.id },
        { session: dbSession },
      );
      if (boundUser && String(boundUser._id) !== String(existingUser._id)) {
        throw new AppError(
          403,
          "SUBSCRIPTION_ALREADY_BOUND",
          "This subscription is already associated with another account.",
        );
      }

      if (existingUser.premiumSince instanceof Date) {
        premiumSince = existingUser.premiumSince;
      } else if (
        typeof existingUser.premiumSince === "string" &&
        !Number.isNaN(Date.parse(existingUser.premiumSince))
      ) {
        premiumSince = new Date(existingUser.premiumSince);
      }

      const stripeCustomerId =
        typeof checkoutSession.customer === "string"
          ? checkoutSession.customer
          : checkoutSession.customer?.id;

      await usersCollection.updateOne(
        userFilter,
        {
          $set: {
            isPremium: true,
            subscriptionId: verifiedSubscription.id,
            subscriptionStatus: verifiedSubscription.status,
            premiumSince,
            ...(stripeCustomerId ? { stripeCustomerId } : {}),
            updatedAt: now,
          },
        },
        { session: dbSession },
      );

      const existingPayment = await Payment.findOne({ $or: duplicateOrFilters })
        .session(dbSession);

      if (existingPayment) {
        let dirty = false;
        if (!existingPayment.sessionId) {
          existingPayment.sessionId = checkoutSession.id;
          dirty = true;
        }
        if (invoiceId && !existingPayment.invoiceId) {
          existingPayment.invoiceId = invoiceId;
          dirty = true;
        }
        if (paymentIntentId && !existingPayment.paymentIntent) {
          existingPayment.paymentIntent = paymentIntentId;
          dirty = true;
        }
        if (dirty) {
          await existingPayment.save({ session: dbSession });
        }
        alreadyVerified = true;
        savedPayment = serializeRecord(existingPayment.toObject());
        return;
      }

      const [createdPayment] = await Payment.create(
        [
          {
            userId,
            customerId: userId,
            paymentType: "SUBSCRIPTION",
            sessionId: checkoutSession.id,
            ...(invoiceId ? { invoiceId } : {}),
            ...(customerEmail ? { customerEmail } : {}),
            ...(paymentIntentId ? { paymentIntent: paymentIntentId } : {}),
            amount: amountTotal / 100,
            amountTotal,
            currency,
            status: "PAID",
            paymentStatus: checkoutSession.payment_status,
            method: "STRIPE",
            gatewayReference: paymentIntentId ?? checkoutSession.id,
            subscriptionId: verifiedSubscription.id,
            statusHistory: [
              {
                status: "PAID",
                actorId: userId,
                changedAt: now,
              },
            ],
          },
        ],
        { session: dbSession },
      );

      savedPayment = serializeRecord(createdPayment!.toObject());

      await createNotification({
        userId,
        type: "PAYMENT",
        title: "Premium subscription activated",
        message: "Your Stripe payment was verified and Premium access is now active.",
        resourceId: createdPayment!.id,
        session: dbSession,
      });
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      const existingPayment = await Payment.findOne({
        $or: duplicateOrFilters,
      }).lean();
      if (existingPayment) {
        alreadyVerified = true;
        savedPayment = serializeRecord(existingPayment);
      } else {
        throw error;
      }
    } else {
      throw error;
    }
  } finally {
    await dbSession.endSession();
  }

  return {
    verified: true,
    alreadyVerified,
    payment: savedPayment,
    subscription: {
      isPremium: true,
      subscriptionId: verifiedSubscription.id,
      subscriptionStatus: verifiedSubscription.status,
      premiumSince: premiumSince.toISOString(),
      currentPeriodEnd: getSubscriptionPeriodEndIso(verifiedSubscription),
      cancelAtPeriodEnd: Boolean(verifiedSubscription.cancel_at_period_end),
    },
  };
}
