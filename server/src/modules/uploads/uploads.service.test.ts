import assert from "node:assert/strict";
import test from "node:test";
import { createCloudinarySignature } from "./uploads.service.js";

test("Cloudinary signatures are stable and independent of parameter order", () => {
  assert.equal(
    createCloudinarySignature(
      { timestamp: "12345", folder: "ecocollect/customer" },
      "api-secret",
    ),
    createCloudinarySignature(
      { folder: "ecocollect/customer", timestamp: "12345" },
      "api-secret",
    ),
  );
  assert.notEqual(
    createCloudinarySignature(
      { folder: "ecocollect/customer", timestamp: "12345" },
      "api-secret",
    ),
    createCloudinarySignature(
      { folder: "ecocollect/customer", timestamp: "12345" },
      "different-secret",
    ),
  );
});
