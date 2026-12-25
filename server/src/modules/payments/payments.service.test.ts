import assert from "node:assert/strict";
import test from "node:test";
import { AppError } from "../../utils/app-error.js";
import {
  assertAllowedSubscriptionPrice,
  canTransitionPayment,
  isEligibleSubscriptionStatus,
  validateStripeCheckoutSessionForUser,
} from "./payments.service.js";

test("payment records allow only forward payment and refund transitions", () => {
  assert.equal(canTransitionPayment("UNPAID", "PAID"), true);
  assert.equal(canTransitionPayment("UNPAID", "FAILED"), true);
  assert.equal(canTransitionPayment("UNPAID", "CANCELLED"), true);
  assert.equal(canTransitionPayment("PENDING", "PAID"), true);
  assert.equal(canTransitionPayment("PENDING", "FAILED"), true);
  assert.equal(canTransitionPayment("PAID", "REFUNDED"), true);
  assert.equal(canTransitionPayment("PENDING", "CANCELLED"), true);
  assert.equal(canTransitionPayment("FAILED", "PAID"), false);
  assert.equal(canTransitionPayment("REFUNDED", "PAID"), false);
});

test("subscription eligibility allows only active and trialing statuses", () => {
  assert.equal(isEligibleSubscriptionStatus("active"), true);
  assert.equal(isEligibleSubscriptionStatus("trialing"), true);
  assert.equal(isEligibleSubscriptionStatus("incomplete"), false);
  assert.equal(isEligibleSubscriptionStatus("past_due"), false);
  assert.equal(isEligibleSubscriptionStatus("canceled"), false);
  assert.equal(isEligibleSubscriptionStatus("unpaid"), false);
});

test("stripe verification accepts a paid complete subscription owned by the user", () => {
  assert.doesNotThrow(() =>
    validateStripeCheckoutSessionForUser(
      {
        id: "cs_test_123",
        status: "complete",
        mode: "subscription",
        payment_status: "paid",
        client_reference_id: "user_1",
        metadata: { userId: "user_1" },
      },
      {
        id: "sub_123",
        status: "active",
        metadata: { userId: "user_1" },
      },
      "user_1",
    ),
  );
});

test("stripe verification rejects expired, unpaid, non-subscription, mismatched, and inactive sessions", () => {
  const validSub = { id: "sub_1", status: "active", metadata: { userId: "u1" } };

  assert.throws(
    () =>
      validateStripeCheckoutSessionForUser(
        {
          id: "cs_1",
          status: "expired",
          mode: "subscription",
          payment_status: "unpaid",
          metadata: { userId: "u1" },
        },
        validSub,
        "u1",
      ),
    (error: unknown) => error instanceof AppError && error.code === "CHECKOUT_SESSION_EXPIRED",
  );

  assert.throws(
    () =>
      validateStripeCheckoutSessionForUser(
        {
          id: "cs_2",
          status: "complete",
          mode: "payment",
          payment_status: "paid",
          metadata: { userId: "u1" },
        },
        validSub,
        "u1",
      ),
    (error: unknown) => error instanceof AppError && error.code === "INVALID_CHECKOUT_MODE",
  );

  assert.throws(
    () =>
      validateStripeCheckoutSessionForUser(
        {
          id: "cs_3",
          status: "complete",
          mode: "subscription",
          payment_status: "paid",
          metadata: { userId: "other_user" },
        },
        validSub,
        "u1",
      ),
    (error: unknown) => error instanceof AppError && error.statusCode === 403,
  );

  assert.throws(
    () =>
      validateStripeCheckoutSessionForUser(
        {
          id: "cs_4",
          status: "complete",
          mode: "subscription",
          payment_status: "unpaid",
          metadata: { userId: "u1" },
        },
        validSub,
        "u1",
      ),
    (error: unknown) => error instanceof AppError && error.code === "PAYMENT_NOT_PAID",
  );

  assert.throws(
    () =>
      validateStripeCheckoutSessionForUser(
        {
          id: "cs_5",
          status: "complete",
          mode: "subscription",
          payment_status: "paid",
          metadata: { userId: "u1" },
        },
        { id: "sub_2", status: "active", metadata: { userId: "other_user" } },
        "u1",
      ),
    (error: unknown) => error instanceof AppError && error.code === "SUBSCRIPTION_OWNERSHIP_MISMATCH",
  );

  assert.throws(
    () =>
      validateStripeCheckoutSessionForUser(
        {
          id: "cs_6",
          status: "complete",
          mode: "subscription",
          payment_status: "paid",
          metadata: { userId: "u1" },
        },
        { id: "sub_3", status: "incomplete", metadata: { userId: "u1" } },
        "u1",
      ),
    (error: unknown) => error instanceof AppError && error.code === "SUBSCRIPTION_NOT_ACTIVE",
  );
});

test("subscription price allowlist rejects unauthorized prices and invalid quantities", () => {
  const allowlist = ["price_monthly_123", "price_yearly_456"];

  assert.doesNotThrow(() =>
    assertAllowedSubscriptionPrice(
      {
        id: "sub_ok",
        status: "active",
        items: { data: [{ price: { id: "price_monthly_123" }, quantity: 1 }] },
      },
      allowlist,
    ),
  );

  assert.throws(
    () =>
      assertAllowedSubscriptionPrice(
        {
          id: "sub_bad_price",
          status: "active",
          items: { data: [{ price: { id: "price_cheap_999" }, quantity: 1 }] },
        },
        allowlist,
      ),
    (error: unknown) =>
      error instanceof AppError && error.code === "UNRECOGNIZED_SUBSCRIPTION_PRICE",
  );

  assert.throws(
    () =>
      assertAllowedSubscriptionPrice(
        {
          id: "sub_bad_qty",
          status: "active",
          items: { data: [{ price: { id: "price_monthly_123" }, quantity: 3 }] },
        },
        allowlist,
      ),
    (error: unknown) =>
      error instanceof AppError && error.code === "INVALID_SUBSCRIPTION_QUANTITY",
  );
});
