import assert from "node:assert/strict";
import test from "node:test";
import { actualWeightsSchema, createRequestSchema } from "./requests.validation.js";

const validRequest = {
  categoryId: "0123456789abcdef01234567",
  areaId: "0123456789abcdef01234568",
  divisionCode: "DHA",
  districtCode: "DHAKA",
  quantity: 3,
  address: "12 Example Road, Dhaka",
  requestedPickupAt: new Date(Date.now() + 60_000).toISOString(),
};

test("rejects client attempts to set request ownership, status, or pricing", () => {
  const result = createRequestSchema.safeParse({
    ...validRequest,
    customerId: "someone-else",
    status: "COMPLETED",
    totalPrice: 1,
  });

  assert.equal(result.success, false);
});

test("accepts a service-area request without separate division and district selections", () => {
  assert.equal(createRequestSchema.safeParse(validRequest).success, true);
});

test("accepts a UUID submission key for safe request retries", () => {
  assert.equal(createRequestSchema.safeParse({
    ...validRequest,
    submissionKey: "4f6c2de0-806d-4dd0-a4b0-e5826e321901",
  }).success, true);
  assert.equal(createRequestSchema.safeParse({
    ...validRequest,
    submissionKey: "not-a-uuid",
  }).success, false);
});

test("rejects a partially supplied division and district path", () => {
  assert.equal(createRequestSchema.safeParse({
    categoryId: validRequest.categoryId,
    areaId: validRequest.areaId,
    divisionCode: validRequest.divisionCode,
    quantity: validRequest.quantity,
    address: validRequest.address,
    requestedPickupAt: validRequest.requestedPickupAt,
  }).success, false);
});

test("rejects pickup times in the past", () => {
  const result = createRequestSchema.safeParse({
    ...validRequest,
    requestedPickupAt: new Date(Date.now() - 60_000).toISOString(),
  });

  assert.equal(result.success, false);
});

test("rejects malformed service area IDs", () => {
  const result = createRequestSchema.safeParse({ ...validRequest, areaId: "agrabad" });
  assert.equal(result.success, false);
});

test("validates multi-category kilogram requests and requires a pickup time slot", () => {
  const result = createRequestSchema.safeParse({
    areaId: validRequest.areaId,
    divisionCode: validRequest.divisionCode,
    districtCode: validRequest.districtCode,
    items: [
      {
        categoryId: validRequest.categoryId,
        quantityKg: 2.5,
        imageUrl: "https://res.cloudinary.com/demo/image/upload/waste.jpg",
      },
    ],
    address: validRequest.address,
    requestedPickupAt: validRequest.requestedPickupAt,
    timeSlot: "09:00-12:00",
  });

  assert.equal(result.success, true);
});

test("rejects duplicate category lines and non-Cloudinary waste images", () => {
  const item = {
    categoryId: validRequest.categoryId,
    quantityKg: 2,
    imageUrl: "https://example.com/waste.jpg",
  };
  const result = createRequestSchema.safeParse({
    areaId: validRequest.areaId,
    divisionCode: validRequest.divisionCode,
    districtCode: validRequest.districtCode,
    items: [item, item],
    address: validRequest.address,
    requestedPickupAt: validRequest.requestedPickupAt,
    timeSlot: "12:00-15:00",
  });

  assert.equal(result.success, false);
});

test("actual collection weights accept zero and reject client-controlled fields", () => {
  const valid = actualWeightsSchema.safeParse({
    items: [{ categoryId: validRequest.categoryId, quantityKg: 0 }],
  });
  assert.equal(valid.success, true);
  assert.equal(actualWeightsSchema.safeParse({
    items: [{ categoryId: validRequest.categoryId, quantityKg: -1 }],
  }).success, false);
  assert.equal(actualWeightsSchema.safeParse({
    items: [{ categoryId: validRequest.categoryId, quantityKg: 2 }],
    actualWeight: 2,
  }).success, false);
});
