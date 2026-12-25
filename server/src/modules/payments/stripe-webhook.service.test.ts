import assert from "node:assert/strict";
import test from "node:test";
import Stripe from "stripe";
import {
  extractInvoicePaymentIntentId,
  extractInvoiceSubscriptionId,
  extractInvoiceUserId,
  resolveSubscriptionPremiumState,
} from "./stripe-webhook.service.js";

test("extracts invoice subscriptionId across legacy and parent invoice formats", () => {
  assert.equal(
    extractInvoiceSubscriptionId({ subscription: "sub_legacy_123" }),
    "sub_legacy_123",
  );
  assert.equal(
    extractInvoiceSubscriptionId({
      parent: {
        subscription_details: { subscription: "sub_parent_456" },
      },
    }),
    "sub_parent_456",
  );
  assert.equal(
    extractInvoiceSubscriptionId({
      parent: {
        subscription_details: { subscription: { id: "sub_obj_789" } },
      },
    }),
    "sub_obj_789",
  );
  assert.equal(extractInvoiceSubscriptionId({}), undefined);
});

test("extracts invoice userId metadata across legacy and parent invoice formats", () => {
  assert.equal(
    extractInvoiceUserId({
      parent: {
        subscription_details: { metadata: { userId: "user_parent" } },
      },
    }),
    "user_parent",
  );
  assert.equal(
    extractInvoiceUserId({
      subscription_details: { metadata: { userId: "user_legacy" } },
    }),
    "user_legacy",
  );
  assert.equal(extractInvoiceUserId({}), undefined);
});

test("extracts invoice payment intent ID across legacy and newer payments array formats", () => {
  assert.equal(
    extractInvoicePaymentIntentId({ payment_intent: "pi_direct_1" }),
    "pi_direct_1",
  );
  assert.equal(
    extractInvoicePaymentIntentId({
      payments: {
        data: [{ payment: { payment_intent: "pi_nested_2" } }],
      },
    }),
    "pi_nested_2",
  );
  assert.equal(extractInvoicePaymentIntentId({}), undefined);
});

test("resolves premium state accurately and preserves existing premiumSince", () => {
  const existing = new Date("2026-01-01T00:00:00.000Z");
  const now = new Date("2026-12-25T00:00:00.000Z");

  assert.deepEqual(resolveSubscriptionPremiumState("active", existing, now), {
    isPremium: true,
    premiumSince: existing,
  });
  assert.deepEqual(resolveSubscriptionPremiumState("trialing", null, now), {
    isPremium: true,
    premiumSince: now,
  });
  assert.deepEqual(resolveSubscriptionPremiumState("past_due", existing, now), {
    isPremium: false,
  });
  assert.deepEqual(resolveSubscriptionPremiumState("canceled", existing, now), {
    isPremium: false,
  });
  assert.deepEqual(resolveSubscriptionPremiumState("unpaid", existing, now), {
    isPremium: false,
  });
});

test("Stripe webhook signature verification accepts valid signed raw payload and rejects tampered/missing signatures", () => {
  const stripeClient = new Stripe("sk_test_dummy_key_for_signature_check");
  const webhookSecret = "whsec_test_secret_1234567890";
  const payload = JSON.stringify({
    id: "evt_test_123",
    object: "event",
    type: "customer.subscription.deleted",
    data: { object: { id: "sub_test_123", status: "canceled" } },
  });
  const rawBody = Buffer.from(payload, "utf8");

  const validSignature = stripeClient.webhooks.generateTestHeaderString({
    payload,
    secret: webhookSecret,
  });

  const verifiedEvent = stripeClient.webhooks.constructEvent(
    rawBody,
    validSignature,
    webhookSecret,
  );
  assert.equal(verifiedEvent.id, "evt_test_123");
  assert.equal(verifiedEvent.type, "customer.subscription.deleted");

  const tamperedBody = Buffer.from(
    payload.replace("canceled", "active"),
    "utf8",
  );
  assert.throws(() =>
    stripeClient.webhooks.constructEvent(
      tamperedBody,
      validSignature,
      webhookSecret,
    ),
  );

  assert.throws(() =>
    stripeClient.webhooks.constructEvent(rawBody, "", webhookSecret),
  );
});
