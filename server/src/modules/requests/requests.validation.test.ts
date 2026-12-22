import assert from "node:assert/strict";
import test from "node:test";
import { createRequestSchema } from "./requests.validation.js";

const validRequest = {
  categoryId: "0123456789abcdef01234567",
  areaId: "0123456789abcdef01234568",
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

test("rejects pickup times in the past", () => {
  const result = createRequestSchema.safeParse({
    ...validRequest,
    requestedPickupAt: new Date(Date.now() - 60_000).toISOString(),
  });

  assert.equal(result.success, false);
});

test("validates multi-category kilogram requests and requires a pickup time slot", () => {
  const result = createRequestSchema.safeParse({
    areaId: validRequest.areaId,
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
    items: [item, item],
    address: validRequest.address,
    requestedPickupAt: validRequest.requestedPickupAt,
    timeSlot: "12:00-15:00",
  });

  assert.equal(result.success, false);
});
