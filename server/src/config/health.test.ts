import assert from "node:assert/strict";
import test from "node:test";
import { pingDatabase } from "./health.js";

test("database health ping returns false for connection failure", async () => {
  const database = {
    admin: () => ({
      ping: async () => {
        throw new Error("connection failed");
      },
    }),
  };
  assert.equal(await pingDatabase(database as never), false);
});

test("database health ping returns true for successful connection", async () => {
  const database = {
    admin: () => ({
      ping: async () => ({ ok: 1 }),
    }),
  };
  assert.equal(await pingDatabase(database as never), true);
});
