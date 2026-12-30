import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import {
  decideDemoAccountAction,
  demoAccounts,
  parseDemoInput,
} from "./seed-demo.js";

const validEnvironment = {
  DEMO_ENV_ENABLED: "true",
  DEMO_ENVIRONMENT: "demo",
  DEMO_ADMIN_EMAIL: "admin-demo@gmail.com",
  DEMO_ADMIN_PASSWORD: randomBytes(24).toString("base64url"),
  DEMO_OPERATOR_EMAIL: "operator-demo@gmail.com",
  DEMO_OPERATOR_PASSWORD: randomBytes(24).toString("base64url"),
  DEMO_CUSTOMER_EMAIL: "customer-demo@gmail.com",
  DEMO_CUSTOMER_PASSWORD: randomBytes(24).toString("base64url"),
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
  assert.throws(
    () =>
      parseDemoInput({
        ...validEnvironment,
        DEMO_CUSTOMER_EMAIL: "customer-demo@example.com",
      }),
    /Gmail/,
  );
});

test("demo seed uses fixed names and a seed-only synthetic phone", () => {
  const accounts = demoAccounts(parseDemoInput(validEnvironment));
  assert.deepEqual(
    accounts.map(({ role, account }) => ({
      role,
      name: account.name,
      phone: account.phone,
    })),
    [
      { role: "ADMIN", name: "Admin Demo", phone: "DEMO-SEED-0001" },
      { role: "OPERATOR", name: "Operator Demo", phone: "DEMO-SEED-0001" },
      { role: "CUSTOMER", name: "Customer Demo", phone: "DEMO-SEED-0001" },
    ],
  );
});

test("demo seed creates absent accounts and repairs only marked accounts", () => {
  assert.equal(decideDemoAccountAction(null), "create");
  assert.equal(decideDemoAccountAction({ demoAccount: true }), "repair");
  assert.equal(decideDemoAccountAction({ demoAccount: false }), "conflict");
  assert.equal(decideDemoAccountAction({}), "conflict");
});
