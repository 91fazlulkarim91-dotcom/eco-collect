import assert from "node:assert/strict";
import test from "node:test";
import {
  canAssignOperator,
  canRejectRequest,
  assertAreaAvailable,
  assertCategoryAvailable,
  buildRequestScope,
  canTransitionRequest,
  hasRecordedActualWeights,
} from "./requests.service.js";

test("customers can only cancel pending collection requests", () => {
  assert.equal(canTransitionRequest("CUSTOMER", "REQUESTED", "CANCELLED"), true);
  assert.equal(canTransitionRequest("CUSTOMER", "APPROVED", "CANCELLED"), true);
  assert.equal(canTransitionRequest("CUSTOMER", "SCHEDULED", "CANCELLED"), true);
  assert.equal(canTransitionRequest("CUSTOMER", "IN_PROGRESS", "CANCELLED"), false);
  assert.equal(canTransitionRequest("CUSTOMER", "PENDING", "CANCELLED"), true);
  assert.equal(canTransitionRequest("CUSTOMER", "PENDING", "ASSIGNED"), false);
  assert.equal(canTransitionRequest("CUSTOMER", "ASSIGNED", "CANCELLED"), false);
});

test("operators may advance only their assigned request workflow", () => {
  assert.equal(canTransitionRequest("OPERATOR", "ASSIGNED", "ACCEPTED"), true);
  assert.equal(canTransitionRequest("OPERATOR", "SCHEDULED", "ACCEPTED"), true);
  assert.equal(canTransitionRequest("OPERATOR", "ACCEPTED", "IN_PROGRESS"), true);
  assert.equal(canTransitionRequest("OPERATOR", "IN_PROGRESS", "COMPLETED"), true);
  assert.equal(canTransitionRequest("OPERATOR", "PENDING", "COMPLETED"), false);
  assert.equal(canTransitionRequest("ADMIN", "PENDING", "ASSIGNED"), false);
  assert.equal(canTransitionRequest("ADMIN", "IN_PROGRESS", "CANCELLED"), true);
});

test("request completion requires recorded actual collection weights", () => {
  assert.equal(hasRecordedActualWeights(undefined), false);
  assert.equal(hasRecordedActualWeights(Number.NaN), false);
  assert.equal(hasRecordedActualWeights(-1), false);
  assert.equal(hasRecordedActualWeights(0), true);
  assert.equal(hasRecordedActualWeights(2.75), true);
});

test("assignment and rejection are limited to pre-collection pending states", () => {
  assert.equal(canAssignOperator("REQUESTED"), true);
  assert.equal(canAssignOperator("SCHEDULED"), true);
  assert.equal(canAssignOperator("PENDING"), true);
  assert.equal(canAssignOperator("ACCEPTED"), true);
  assert.equal(canAssignOperator("IN_PROGRESS"), false);
  assert.equal(canRejectRequest("PENDING"), true);
  assert.equal(canRejectRequest("REQUESTED"), true);
  assert.equal(canRejectRequest("SCHEDULED"), false);
  assert.equal(canRejectRequest("ASSIGNED"), false);
});

test("inactive or missing service areas cannot be used for new requests", () => {
  assert.throws(() => assertAreaAvailable(null), { code: "AREA_UNAVAILABLE" });
  assert.throws(() => assertAreaAvailable({ isActive: false }), { code: "AREA_UNAVAILABLE" });
  assert.doesNotThrow(() => assertAreaAvailable({ isActive: true }));
});

test("record queries are scoped to the authenticated customer or operator", () => {
  assert.deepEqual(buildRequestScope("customer-1", "CUSTOMER"), {
    customerId: "customer-1",
  });
  assert.deepEqual(buildRequestScope("operator-1", "OPERATOR"), {
    assignedOperatorId: "operator-1",
  });
  assert.deepEqual(buildRequestScope("admin-1", "ADMIN"), {});
});

test("inactive and unpriced categories cannot be used for new requests", () => {
  assert.throws(
    () => assertCategoryAvailable({ isActive: false, unitPrice: 25 }),
    { code: "CATEGORY_INACTIVE" },
  );
  assert.throws(
    () => assertCategoryAvailable({ isActive: true, unitPrice: 0 }),
    { code: "CATEGORY_UNPRICED" },
  );
  assert.doesNotThrow(() =>
    assertCategoryAvailable({ isActive: true, unitPrice: 25 }),
  );
});
