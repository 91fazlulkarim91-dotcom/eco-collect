import assert from "node:assert/strict";
import test from "node:test";
import { assertExpectedDatabaseName } from "./database.js";

test("database guard accepts only ecocollect_user", () => {
  assert.doesNotThrow(() =>
    assertExpectedDatabaseName("ecocollect_user"),
  );
  assert.throws(
    () => assertExpectedDatabaseName("test"),
    /expected "ecocollect_user"/,
  );
  assert.throws(
    () => assertExpectedDatabaseName("other"),
    /Refusing to start/,
  );
});
