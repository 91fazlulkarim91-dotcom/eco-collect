import mongoose, { type ClientSession } from "mongoose";
import type Stripe from "stripe";
import { createNotification } from "../notifications/notifications.service.js";
import { CollectionRequest } from "../requests/request.model.js";
import { Payment } from "./payment.model.js";
import { isEligibleSubscriptionStatus } from "./payments.service.js";
import { StripeWebhookEvent } from "./stripe-webhook-event.model.js";

const handledStripeEvents = new Set<string>([
  "checkout.session.completed",
  "checkout.session.expired",
  "payment_intent.succeeded",
  "payment_intent.payment_failed",
  "charge.refunded",
  "invoice.paid",
  "invoice.payment_failed",
  "customer.subscription.updated",
  "customer.subscription.deleted",
]);

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function getStripeObjectId(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }
  if (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    value.id.trim()
  ) {
    return value.id.trim();
  }
  return undefined;
}

/**
 * Extracts subscription ID across legacy and newer Stripe Invoice API versions.
 */
export function extractInvoiceSubscriptionId(
  invoice: Record<string, unknown>,
): string | undefined {
  const parent = invoice.parent;
  if (typeof parent === "object" && parent !== null) {
    const subscriptionDetails =
      "subscription_details" in parent ? parent.subscription_details : undefined;
    if (
      typeof subscriptionDetails === "object" &&
      subscriptionDetails !== null &&
      "subscription" in subscriptionDetails
    ) {
      const parentSubId = getStripeObjectId(subscriptionDetails.subscription);
      if (parentSubId) return parentSubId;
    }
  }

  return getStripeObjectId(invoice.subscription);
}

/**
 * Extracts metadata.userId from either legacy invoice.subscription_details
 * or newer invoice.parent.subscription_details.
 */
export function extractInvoiceUserId(
  invoice: Record<string, unknown>,
): string | undefined {
  const parent = invoice.parent;
  if (typeof parent === "object" && parent !== null) {
    const subscriptionDetails =
      "subscription_details" in parent ? parent.subscription_details : undefined;
    if (
      typeof subscriptionDetails === "object" &&
      subscriptionDetails !== null &&
      "metadata" in subscriptionDetails &&
      typeof subscriptionDetails.metadata === "object" &&
      subscriptionDetails.metadata !== null &&
      "userId" in subscriptionDetails.metadata &&
      typeof subscriptionDetails.metadata.userId === "string"
    ) {
      return subscriptionDetails.metadata.userId.trim() || undefined;
    }
  }

  const legacyDetails = invoice.subscription_details;
  if (
    typeof legacyDetails === "object" &&
    legacyDetails !== null &&
    "metadata" in legacyDetails &&
    typeof legacyDetails.metadata === "object" &&
    legacyDetails.metadata !== null &&
    "userId" in legacyDetails.metadata &&
    typeof legacyDetails.metadata.userId === "string"
  ) {
    return legacyDetails.metadata.userId.trim() || undefined;
  }

  return undefined;
}

/**
 * Extracts payment_intent ID across legacy and newer Stripe Invoice payloads.
 */
export function extractInvoicePaymentIntentId(
  invoice: Record<string, unknown>,
): string | undefined {
  const directId = getStripeObjectId(invoice.payment_intent);
  if (directId) return directId;

  const payments = invoice.payments;
  if (
    typeof payments === "object" &&
    payments !== null &&
    "data" in payments &&
    Array.isArray(payments.data)
  ) {
    for (const entry of payments.data) {
      if (typeof entry === "object" && entry !== null && "payment" in entry) {
        const payment = entry.payment;
        if (typeof payment === "object" && payment !== null) {
          const paymentIntentId =
            "payment_intent" in payment
              ? getStripeObjectId(payment.payment_intent)
              : undefined;
          if (paymentIntentId) return paymentIntentId;
        }
      }
    }
  }

  return undefined;
}

export function resolveSubscriptionPremiumState(
  subscriptionStatus: string,
  existingPremiumSince: unknown,
  now = new Date(),
): {
  isPremium: boolean;
  premiumSince?: Date;
} {
  const isPremium = isEligibleSubscriptionStatus(subscriptionStatus);
  if (!isPremium) {
    return { isPremium: false };
  }

  if (existingPremiumSince instanceof Date) {
    return { isPremium: true, premiumSince: existingPremiumSince };
  }
  if (
    typeof existingPremiumSince === "string" &&
    !Number.isNaN(Date.parse(existingPremiumSince))
  ) {
    return { isPremium: true, premiumSince: new Date(existingPremiumSince) };
  }

  return { isPremium: true, premiumSince: now };
}

function buildUserIdFilter(userId: string): Record<string, unknown> {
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

function getNormalizedUserId(userDoc: Record<string, unknown>): string {
  if (typeof userDoc.id === "string" && userDoc.id.trim()) {
    return userDoc.id.trim();
  }
  return String(userDoc._id);
}

async function findTargetUser(
  usersCollection: mongoose.mongo.Collection,
  identifiers: {
    userId?: string | undefined;
    subscriptionId?: string | undefined;
    stripeCustomerId?: string | undefined;
  },
  session: ClientSession,
): Promise<mongoose.mongo.WithId<mongoose.mongo.Document> | null> {
  if (identifiers.userId) {
    const byId = await usersCollection.findOne(
      buildUserIdFilter(identifiers.userId),
      { session },
    );
    if (byId) return byId;
  }
  if (identifiers.subscriptionId) {
    const bySub = await usersCollection.findOne(
      { subscriptionId: identifiers.subscriptionId },
      { session },
    );
    if (bySub) return bySub;
  }
  if (identifiers.stripeCustomerId) {
    const byCustomer = await usersCollection.findOne(
      { stripeCustomerId: identifiers.stripeCustomerId },
      { session },
    );
    if (byCustomer) return byCustomer;
  }
  return null;
}

async function upsertSubscriptionPayment(
  params: {
    userId: string;
    eventId: string;
    sessionId?: string | undefined;
    invoiceId?: string | undefined;
    paymentIntent?: string | undefined;
    customerEmail?: string | undefined;
    subscriptionId?: string | undefined;
    amountTotal: number;
    currency: string;
    paymentStatus: string;
    status: "PAID" | "FAILED";
    session: ClientSession;
  },
): Promise<{ created: boolean; paymentId?: string }> {
  const orFilters: Record<string, unknown>[] = [];
  if (params.sessionId) orFilters.push({ sessionId: params.sessionId });
  if (params.invoiceId) orFilters.push({ invoiceId: params.invoiceId });
  if (params.paymentIntent) orFilters.push({ paymentIntent: params.paymentIntent });

  if (orFilters.length > 0) {
    const existing = await Payment.findOne({ $or: orFilters })
      .session(params.session);

    if (existing) {
      let dirty = false;
      if (params.invoiceId && !existing.invoiceId) {
        existing.invoiceId = params.invoiceId;
        dirty = true;
      }
      if (params.sessionId && !existing.sessionId) {
        existing.sessionId = params.sessionId;
        dirty = true;
      }
      if (params.paymentIntent && !existing.paymentIntent) {
        existing.paymentIntent = params.paymentIntent;
        dirty = true;
      }
      if (params.status === "PAID" && existing.status === "FAILED") {
        existing.status = "PAID";
        existing.paymentStatus = params.paymentStatus;
        existing.statusHistory.push({
          status: "PAID",
          actorId: "stripe-webhook",
          changedAt: new Date(),
        });
        dirty = true;
      }
      if (dirty) {
        await existing.save({ session: params.session });
      }
      return { created: false, paymentId: existing.id };
    }
  }

  const now = new Date();
  const gatewayReference =
    params.paymentIntent ?? params.invoiceId ?? params.sessionId;
  const [created] = await Payment.create(
    [
      {
        userId: params.userId,
        customerId: params.userId,
        paymentType: "SUBSCRIPTION",
        stripeEventId: params.eventId,
        ...(params.sessionId ? { sessionId: params.sessionId } : {}),
        ...(params.invoiceId ? { invoiceId: params.invoiceId } : {}),
        ...(params.paymentIntent ? { paymentIntent: params.paymentIntent } : {}),
        ...(params.customerEmail ? { customerEmail: params.customerEmail } : {}),
        ...(params.subscriptionId ? { subscriptionId: params.subscriptionId } : {}),
        amount: params.amountTotal / 100,
        amountTotal: params.amountTotal,
        currency: params.currency.toUpperCase(),
        status: params.status,
        paymentStatus: params.paymentStatus,
        method: "STRIPE",
        ...(gatewayReference ? { gatewayReference } : {}),
        statusHistory: [
          {
            status: params.status,
            actorId: "stripe-webhook",
            changedAt: now,
          },
        ],
      },
    ],
    { session: params.session },
  );

  return { created: true, paymentId: created!.id };
}

async function claimWebhookEvent(
  eventId: string,
  eventType: string,
): Promise<{ claimed: boolean; alreadyProcessed: boolean }> {
  try {
    await StripeWebhookEvent.create({
      eventId,
      eventType,
      status: handledStripeEvents.has(eventType) ? "PROCESSING" : "IGNORED",
      ...(handledStripeEvents.has(eventType) ? {} : { processedAt: new Date() }),
    });
    return { claimed: true, alreadyProcessed: false };
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error;
    }

    const existing = await StripeWebhookEvent.findOne({ eventId }).lean();
    if (existing && (existing.status === "PROCESSED" || existing.status === "IGNORED" || existing.status === "PROCESSING")) {
      return { claimed: false, alreadyProcessed: true };
    }

    // Retry only if a prior attempt explicitly failed.
    const retried = await StripeWebhookEvent.findOneAndUpdate(
      { eventId, status: "FAILED" },
      { $set: { status: "PROCESSING" }, $unset: { errorMessage: "" } },
      { new: true },
    );
    return { claimed: Boolean(retried), alreadyProcessed: !retried };
  }
}

async function handleRequestCheckoutCompleted(
  event: Stripe.Event,
  checkoutSession: Stripe.Checkout.Session,
  dbSession: ClientSession,
): Promise<void> {
  const requestId = checkoutSession.metadata?.requestId?.trim();
  const customerId = checkoutSession.metadata?.customerId?.trim();
  const paymentId = checkoutSession.metadata?.paymentId?.trim();
  if (!requestId || !customerId || !paymentId) return;
  if (checkoutSession.client_reference_id?.trim() !== customerId) return;
  if (checkoutSession.payment_status !== "paid") return;

  const payment = await Payment.findById(paymentId).session(dbSession);
  if (!payment || payment.requestId?.toString() !== requestId || payment.customerId !== customerId) return;
  const request = await CollectionRequest.findById(requestId).session(dbSession);
  if (!request || request.customerId !== customerId) return;

  const paymentIntent = getStripeObjectId(checkoutSession.payment_intent);
  const now = new Date();
  payment.status = "PAID";
  payment.paymentStatus = checkoutSession.payment_status;
  payment.method = "STRIPE";
  payment.sessionId = checkoutSession.id;
  if (paymentIntent) payment.paymentIntent = paymentIntent;
  payment.gatewayReference = paymentIntent ?? checkoutSession.id;
  payment.stripeEventId = event.id;
  payment.paidAt = now;
  payment.statusHistory.push({
    status: "PAID",
    actorId: "stripe-webhook",
    changedAt: now,
  });
  await payment.save({ session: dbSession });
}

async function handleCheckoutSessionExpired(
  event: Stripe.Event,
  checkoutSession: Stripe.Checkout.Session,
  dbSession: ClientSession,
): Promise<void> {
  const payment = await Payment.findOne({ sessionId: checkoutSession.id }).session(dbSession);
  if (!payment || payment.status === "PAID" || payment.status === "REFUNDED") return;
  payment.status = "CANCELLED";
  payment.paymentStatus = "expired";
  payment.stripeEventId = event.id;
  payment.statusHistory.push({
    status: "CANCELLED",
    actorId: "stripe-webhook",
    changedAt: new Date(),
  });
  await payment.save({ session: dbSession });
}

async function handlePaymentIntentState(
  event: Stripe.Event,
  paymentIntent: Stripe.PaymentIntent,
  state: "PAID" | "FAILED",
  dbSession: ClientSession,
): Promise<void> {
  const payment = await Payment.findOne({ paymentIntent: paymentIntent.id }).session(dbSession);
  if (!payment) return;
  if (state === "PAID" && payment.status === "PAID") return;
  payment.status = state;
  payment.paymentStatus = state === "PAID" ? "succeeded" : "failed";
  payment.method = "STRIPE";
  payment.gatewayReference = paymentIntent.id;
  payment.stripeEventId = event.id;
  if (state === "PAID") payment.paidAt = new Date();
  payment.statusHistory.push({
    status: state,
    actorId: "stripe-webhook",
    changedAt: new Date(),
  });
  await payment.save({ session: dbSession });
}

async function handleChargeRefunded(
  event: Stripe.Event,
  charge: Stripe.Charge,
  dbSession: ClientSession,
): Promise<void> {
  const paymentIntent = getStripeObjectId(charge.payment_intent);
  if (!paymentIntent) return;
  const payment = await Payment.findOne({ paymentIntent }).session(dbSession);
  if (!payment || payment.status === "REFUNDED") return;
  payment.status = "REFUNDED";
  payment.paymentStatus = "refunded";
  payment.stripeEventId = event.id;
  payment.statusHistory.push({
    status: "REFUNDED",
    actorId: "stripe-webhook",
    changedAt: new Date(),
  });
  await payment.save({ session: dbSession });
}

async function handleCheckoutSessionCompleted(
  stripeClient: Stripe,
  event: Stripe.Event,
  checkoutSession: Stripe.Checkout.Session,
  usersCollection: mongoose.mongo.Collection,
  dbSession: ClientSession,
): Promise<void> {
  if (checkoutSession.mode === "payment") {
    await handleRequestCheckoutCompleted(event, checkoutSession, dbSession);
    return;
  }
  if (checkoutSession.mode !== "subscription") {
    return;
  }

  const subscriptionId = getStripeObjectId(checkoutSession.subscription);
  if (!subscriptionId) {
    return;
  }

  const subscription = await stripeClient.subscriptions.retrieve(subscriptionId);
  const stripeCustomerId =
    getStripeObjectId(checkoutSession.customer) ??
    getStripeObjectId(subscription.customer);
  const sessionMetaUserId = checkoutSession.metadata?.userId?.trim() || undefined;
  const subMetaUserId = subscription.metadata?.userId?.trim() || undefined;
  const clientRefUserId = checkoutSession.client_reference_id?.trim() || undefined;

  // Defense-in-depth: refuse activation if ownership identifiers conflict.
  const distinctUserIds = new Set(
    [sessionMetaUserId, subMetaUserId, clientRefUserId].filter(Boolean),
  );
  if (distinctUserIds.size > 1) {
    console.warn("Stripe webhook checkout.session.completed: conflicting userId metadata", {
      eventId: event.id,
      sessionId: checkoutSession.id,
      subscriptionId,
    });
    return;
  }

  const userIdHint = sessionMetaUserId || subMetaUserId || clientRefUserId;

  const userDoc = await findTargetUser(
    usersCollection,
    { userId: userIdHint, subscriptionId, stripeCustomerId },
    dbSession,
  );
  if (!userDoc) {
    console.warn("Stripe webhook checkout.session.completed: user not found", {
      eventId: event.id,
      sessionId: checkoutSession.id,
      subscriptionId,
    });
    return;
  }

  const userId = getNormalizedUserId(userDoc);
  const now = new Date();
  const isPaid = checkoutSession.payment_status === "paid";
  const premiumState = isPaid
    ? resolveSubscriptionPremiumState(subscription.status, userDoc.premiumSince, now)
    : { isPremium: false };

  const updateSet: Record<string, unknown> = {
    subscriptionId: subscription.id,
    subscriptionStatus: subscription.status,
    updatedAt: now,
  };
  if (stripeCustomerId) updateSet.stripeCustomerId = stripeCustomerId;
  if (isPaid) {
    updateSet.isPremium = premiumState.isPremium;
    if (premiumState.premiumSince) {
      updateSet.premiumSince = premiumState.premiumSince;
    }
  }

  await usersCollection.updateOne(
    { _id: userDoc._id },
    { $set: updateSet },
    { session: dbSession },
  );

  if (!isPaid) {
    return;
  }

  const paymentIntent = getStripeObjectId(checkoutSession.payment_intent);
  const invoiceId = getStripeObjectId(checkoutSession.invoice);
  const customerEmail =
    checkoutSession.customer_details?.email ??
    checkoutSession.customer_email ??
    undefined;

  const paymentResult = await upsertSubscriptionPayment({
    userId,
    eventId: event.id,
    sessionId: checkoutSession.id,
    invoiceId,
    paymentIntent,
    customerEmail,
    subscriptionId: subscription.id,
    amountTotal: checkoutSession.amount_total ?? 0,
    currency: checkoutSession.currency ?? "USD",
    paymentStatus: checkoutSession.payment_status,
    status: "PAID",
    session: dbSession,
  });

  if (paymentResult.created && premiumState.isPremium) {
    await createNotification({
      userId,
      type: "PAYMENT",
      title: "Premium subscription activated",
      message: "Your payment has been confirmed and Premium access is now active.",
      ...(paymentResult.paymentId ? { resourceId: paymentResult.paymentId } : {}),
      session: dbSession,
    });
  }
}

async function handleInvoicePaid(
  stripeClient: Stripe,
  event: Stripe.Event,
  invoice: Stripe.Invoice,
  usersCollection: mongoose.mongo.Collection,
  dbSession: ClientSession,
): Promise<void> {
  const invoiceRecord = invoice as unknown as Record<string, unknown>;
  const subscriptionId = extractInvoiceSubscriptionId(invoiceRecord);
  const stripeCustomerId = getStripeObjectId(invoice.customer);
  let subscription: Stripe.Subscription | null = null;

  if (subscriptionId) {
    subscription = await stripeClient.subscriptions.retrieve(subscriptionId);
  }

  const userIdHint =
    extractInvoiceUserId(invoiceRecord) ||
    subscription?.metadata?.userId ||
    undefined;

  const userDoc = await findTargetUser(
    usersCollection,
    { userId: userIdHint, subscriptionId, stripeCustomerId },
    dbSession,
  );
  if (!userDoc) {
    console.warn("Stripe webhook invoice.paid: user not found", {
      eventId: event.id,
      invoiceId: invoice.id,
      subscriptionId,
    });
    return;
  }

  const userId = getNormalizedUserId(userDoc);
  const now = new Date();
  const subscriptionStatus = subscription?.status ?? "active";
  const premiumState = resolveSubscriptionPremiumState(
    subscriptionStatus,
    userDoc.premiumSince,
    now,
  );

  const updateSet: Record<string, unknown> = {
    isPremium: premiumState.isPremium,
    subscriptionStatus,
    updatedAt: now,
  };
  if (subscriptionId) updateSet.subscriptionId = subscriptionId;
  if (stripeCustomerId) updateSet.stripeCustomerId = stripeCustomerId;
  if (premiumState.premiumSince) updateSet.premiumSince = premiumState.premiumSince;

  await usersCollection.updateOne(
    { _id: userDoc._id },
    { $set: updateSet },
    { session: dbSession },
  );

  const paymentIntent = extractInvoicePaymentIntentId(invoiceRecord);
  const customerEmail =
    typeof invoice.customer_email === "string" && invoice.customer_email
      ? invoice.customer_email
      : undefined;

  const paymentResult = await upsertSubscriptionPayment({
    userId,
    eventId: event.id,
    invoiceId: invoice.id,
    paymentIntent,
    customerEmail,
    subscriptionId,
    amountTotal: invoice.amount_paid ?? 0,
    currency: invoice.currency ?? "USD",
    paymentStatus: "paid",
    status: "PAID",
    session: dbSession,
  });

  if (paymentResult.created && invoice.billing_reason === "subscription_cycle") {
    await createNotification({
      userId,
      type: "PAYMENT",
      title: "Subscription renewed",
      message: "Your EcoCollect Premium subscription renewal payment succeeded.",
      ...(paymentResult.paymentId ? { resourceId: paymentResult.paymentId } : {}),
      session: dbSession,
    });
  }
}

async function handleInvoicePaymentFailed(
  stripeClient: Stripe,
  event: Stripe.Event,
  invoice: Stripe.Invoice,
  usersCollection: mongoose.mongo.Collection,
  dbSession: ClientSession,
): Promise<void> {
  const invoiceRecord = invoice as unknown as Record<string, unknown>;
  const subscriptionId = extractInvoiceSubscriptionId(invoiceRecord);
  const stripeCustomerId = getStripeObjectId(invoice.customer);
  let subscription: Stripe.Subscription | null = null;

  if (subscriptionId) {
    subscription = await stripeClient.subscriptions.retrieve(subscriptionId);
  }

  const userIdHint =
    extractInvoiceUserId(invoiceRecord) ||
    subscription?.metadata?.userId ||
    undefined;

  const userDoc = await findTargetUser(
    usersCollection,
    { userId: userIdHint, subscriptionId, stripeCustomerId },
    dbSession,
  );
  if (!userDoc) {
    console.warn("Stripe webhook invoice.payment_failed: user not found", {
      eventId: event.id,
      invoiceId: invoice.id,
      subscriptionId,
    });
    return;
  }

  const userId = getNormalizedUserId(userDoc);
  const now = new Date();
  const subscriptionStatus = subscription?.status ?? "past_due";
  const isPremium = isEligibleSubscriptionStatus(subscriptionStatus);

  const updateSet: Record<string, unknown> = {
    isPremium,
    subscriptionStatus,
    updatedAt: now,
  };
  if (subscriptionId) updateSet.subscriptionId = subscriptionId;
  if (stripeCustomerId) updateSet.stripeCustomerId = stripeCustomerId;

  await usersCollection.updateOne(
    { _id: userDoc._id },
    { $set: updateSet },
    { session: dbSession },
  );

  const paymentIntent = extractInvoicePaymentIntentId(invoiceRecord);
  const customerEmail =
    typeof invoice.customer_email === "string" && invoice.customer_email
      ? invoice.customer_email
      : undefined;

  const paymentResult = await upsertSubscriptionPayment({
    userId,
    eventId: event.id,
    invoiceId: invoice.id,
    paymentIntent,
    customerEmail,
    subscriptionId,
    amountTotal: invoice.amount_due ?? 0,
    currency: invoice.currency ?? "USD",
    paymentStatus: "failed",
    status: "FAILED",
    session: dbSession,
  });

  if (paymentResult.created) {
    await createNotification({
      userId,
      type: "PAYMENT",
      title: "Subscription payment failed",
      message:
        "We could not process your latest Premium subscription payment. Please update your payment method.",
      ...(paymentResult.paymentId ? { resourceId: paymentResult.paymentId } : {}),
      session: dbSession,
    });
  }
}

async function handleSubscriptionUpdated(
  event: Stripe.Event,
  subscription: Stripe.Subscription,
  usersCollection: mongoose.mongo.Collection,
  dbSession: ClientSession,
): Promise<void> {
  const stripeCustomerId = getStripeObjectId(subscription.customer);
  const userIdHint = subscription.metadata?.userId || undefined;

  const userDoc = await findTargetUser(
    usersCollection,
    { userId: userIdHint, subscriptionId: subscription.id, stripeCustomerId },
    dbSession,
  );
  if (!userDoc) {
    console.warn("Stripe webhook customer.subscription.updated: user not found", {
      eventId: event.id,
      subscriptionId: subscription.id,
    });
    return;
  }

  const now = new Date();
  const premiumState = resolveSubscriptionPremiumState(
    subscription.status,
    userDoc.premiumSince,
    now,
  );

  const updateSet: Record<string, unknown> = {
    isPremium: premiumState.isPremium,
    subscriptionId: subscription.id,
    subscriptionStatus: subscription.status,
    updatedAt: now,
  };
  if (stripeCustomerId) updateSet.stripeCustomerId = stripeCustomerId;
  if (premiumState.premiumSince) updateSet.premiumSince = premiumState.premiumSince;

  await usersCollection.updateOne(
    { _id: userDoc._id },
    { $set: updateSet },
    { session: dbSession },
  );
}

async function handleSubscriptionDeleted(
  event: Stripe.Event,
  subscription: Stripe.Subscription,
  usersCollection: mongoose.mongo.Collection,
  dbSession: ClientSession,
): Promise<void> {
  const stripeCustomerId = getStripeObjectId(subscription.customer);
  const userIdHint = subscription.metadata?.userId || undefined;

  const userDoc = await findTargetUser(
    usersCollection,
    { userId: userIdHint, subscriptionId: subscription.id, stripeCustomerId },
    dbSession,
  );
  if (!userDoc) {
    console.warn("Stripe webhook customer.subscription.deleted: user not found", {
      eventId: event.id,
      subscriptionId: subscription.id,
    });
    return;
  }

  const userId = getNormalizedUserId(userDoc);
  const finalStatus = subscription.status || "canceled";
  const updateSet: Record<string, unknown> = {
    isPremium: false,
    subscriptionId: subscription.id,
    subscriptionStatus: finalStatus,
    updatedAt: new Date(),
  };
  if (stripeCustomerId) updateSet.stripeCustomerId = stripeCustomerId;

  await usersCollection.updateOne(
    { _id: userDoc._id },
    { $set: updateSet },
    { session: dbSession },
  );

  await createNotification({
    userId,
    type: "PAYMENT",
    title: "Premium subscription ended",
    message:
      "Your EcoCollect Premium subscription has ended. You can resubscribe anytime from the pricing page.",
    resourceId: subscription.id,
    session: dbSession,
  });
}

export async function processStripeWebhookEvent(
  stripeClient: Stripe,
  event: Stripe.Event,
): Promise<{ status: "processed" | "duplicate" | "ignored" }> {
  const claim = await claimWebhookEvent(event.id, event.type);
  if (!claim.claimed) {
    return { status: "duplicate" };
  }

  if (!handledStripeEvents.has(event.type)) {
    return { status: "ignored" };
  }

  const database = mongoose.connection.db;
  if (!database) {
    await StripeWebhookEvent.updateOne(
      { eventId: event.id },
      { $set: { status: "FAILED", errorMessage: "Database connection unavailable." } },
    );
    throw new Error("Database connection is not ready.");
  }

  const usersCollection = database.collection("user");
  const dbSession = await mongoose.startSession();

  try {
    await dbSession.withTransaction(async () => {
      switch (event.type) {
        case "checkout.session.completed":
          await handleCheckoutSessionCompleted(
            stripeClient,
            event,
            event.data.object as Stripe.Checkout.Session,
            usersCollection,
            dbSession,
          );
          break;
        case "checkout.session.expired":
          await handleCheckoutSessionExpired(
            event,
            event.data.object as Stripe.Checkout.Session,
            dbSession,
          );
          break;
        case "payment_intent.succeeded":
          await handlePaymentIntentState(
            event,
            event.data.object as Stripe.PaymentIntent,
            "PAID",
            dbSession,
          );
          break;
        case "payment_intent.payment_failed":
          await handlePaymentIntentState(
            event,
            event.data.object as Stripe.PaymentIntent,
            "FAILED",
            dbSession,
          );
          break;
        case "charge.refunded":
          await handleChargeRefunded(
            event,
            event.data.object as Stripe.Charge,
            dbSession,
          );
          break;
        case "invoice.paid":
          await handleInvoicePaid(
            stripeClient,
            event,
            event.data.object as Stripe.Invoice,
            usersCollection,
            dbSession,
          );
          break;
        case "invoice.payment_failed":
          await handleInvoicePaymentFailed(
            stripeClient,
            event,
            event.data.object as Stripe.Invoice,
            usersCollection,
            dbSession,
          );
          break;
        case "customer.subscription.updated":
          await handleSubscriptionUpdated(
            event,
            event.data.object as Stripe.Subscription,
            usersCollection,
            dbSession,
          );
          break;
        case "customer.subscription.deleted":
          await handleSubscriptionDeleted(
            event,
            event.data.object as Stripe.Subscription,
            usersCollection,
            dbSession,
          );
          break;
        default:
          break;
      }

      await StripeWebhookEvent.updateOne(
        { eventId: event.id },
        { $set: { status: "PROCESSED", processedAt: new Date() } },
        { session: dbSession },
      );
    });

    return { status: "processed" };
  } catch (error) {
    const message =
      error instanceof Error ? error.message.slice(0, 1000) : "Unknown webhook error";
    await StripeWebhookEvent.updateOne(
      { eventId: event.id },
      { $set: { status: "FAILED", errorMessage: message } },
    ).catch(() => undefined);
    throw error;
  } finally {
    await dbSession.endSession();
  }
}
