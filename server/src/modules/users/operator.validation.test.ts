import assert from "node:assert/strict";
import test from "node:test";
import { createOperatorSchema } from "./operator.validation.js";

test("normalizes valid operator email addresses", () => {
  const result = createOperatorSchema.parse({
    name: "Eco Operator",
    email: "  OPERATOR@EXAMPLE.COM ",
    password: "a-secure-operator-password",
    phone: "+8801712345678",
  });

  assert.equal(result.email, "operator@example.com");
});

test("rejects client-supplied role fields", () => {
  const result = createOperatorSchema.safeParse({
    name: "Eco Operator",
    email: "operator@example.com",
    password: "a-secure-operator-password",
    phone: "+8801712345678",
    role: "ADMIN",
  });

  assert.equal(result.success, false);
});
