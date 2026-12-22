import assert from "node:assert/strict";
import test from "node:test";
import { canTransitionPayment } from "./payments.service.js";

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
