import assert from "node:assert/strict";
import test from "node:test";
import {
  buildRoleAuthRoute,
  getRoleDashboardPath,
  getRoleMismatchMessage,
  parseAuthRole,
} from "./auth-role.ts";

test("role selection routes preserve existing login/register flows", () => {
  assert.equal(buildRoleAuthRoute("login", "CUSTOMER"), "/login?role=CUSTOMER");
  assert.equal(buildRoleAuthRoute("login", "OPERATOR"), "/login?role=OPERATOR");
  assert.equal(buildRoleAuthRoute("login", "ADMIN"), "/login?role=ADMIN");
  assert.equal(buildRoleAuthRoute("register", "CUSTOMER"), "/register?role=CUSTOMER");
  assert.equal(
    buildRoleAuthRoute("register", "OPERATOR"),
    "/login?role=OPERATOR&notice=registration-disabled",
  );
  assert.equal(
    buildRoleAuthRoute("register", "ADMIN"),
    "/login?role=ADMIN&notice=registration-disabled",
  );
});

test("role dashboard redirects map to actual database roles", () => {
  assert.equal(getRoleDashboardPath("ADMIN"), "/admin/dashboard");
  assert.equal(getRoleDashboardPath("OPERATOR"), "/operator/dashboard");
  assert.equal(getRoleDashboardPath("CUSTOMER"), "/dashboard");
});

test("role mismatch is blocked with a clear message", () => {
  assert.equal(getRoleMismatchMessage("CUSTOMER", "CUSTOMER"), null);
  assert.match(
    getRoleMismatchMessage("CUSTOMER", "ADMIN") ?? "",
    /account is customer, not admin/i,
  );
  assert.equal(parseAuthRole("ADMIN"), "ADMIN");
  assert.equal(parseAuthRole("unknown"), null);
});
