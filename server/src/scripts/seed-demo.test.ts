import assert from "node:assert/strict";
import test from "node:test";
import {
  decideDemoAccountAction,
  parseDemoInput,
} from "./seed-demo.js";

const validEnvironment = {
  DEMO_ENV_ENABLED: "true",
  DEMO_ENVIRONMENT: "demo",
  DEMO_ADMIN_NAME: "Admin Demo",
  DEMO_ADMIN_EMAIL: "admin-demo@example.com",
  DEMO_ADMIN_PASSWORD: "admin-demo-password",
  DEMO_ADMIN_PHONE: "+8801700000001",
  DEMO_OPERATOR_NAME: "Operator Demo",
  DEMO_OPERATOR_EMAIL: "operator-demo@example.com",
  DEMO_OPERATOR_PASSWORD: "operator-demo-password",
  DEMO_OPERATOR_PHONE: "+8801700000002",
  DEMO_CUSTOMER_NAME: "Customer Demo",
  DEMO_CUSTOMER_EMAIL: "customer-demo@example.com",
  DEMO_CUSTOMER_PASSWORD: "customer-demo-password",
  DEMO_CUSTOMER_PHONE: "+8801700000003",
};

test("demo seed requires explicit demo environment and credentials", () => {
  assert.throws(() => parseDemoInput({}), /DEMO_ENV_ENABLED/);
  assert.throws(
    () => parseDemoInput({ ...validEnvironment, DEMO_ENV_ENABLED: "false" }),
    /DEMO_ENV_ENABLED/,
  );
  assert.throws(
    () => parseDemoInput({ ...validEnvironment, DEMO_CUSTOMER_PASSWORD: "" }),
    /DEMO_CUSTOMER_PASSWORD/,
  );
  assert.equal(parseDemoInput(validEnvironment).DEMO_ENVIRONMENT, "demo");
});

test("demo seed creates absent accounts and repairs only marked accounts", () => {
  assert.equal(decideDemoAccountAction(null), "create");
  assert.equal(decideDemoAccountAction({ demoAccount: true }), "repair");
  assert.equal(decideDemoAccountAction({ demoAccount: false }), "conflict");
  assert.equal(decideDemoAccountAction({}), "conflict");
});
