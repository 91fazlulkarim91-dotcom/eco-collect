import assert from "node:assert/strict";
import test from "node:test";
import type { NextFunction, Request, Response } from "express";
import { authorizeRoles } from "./authorize.js";
import { AppError } from "../utils/app-error.js";

function runAuthorization(role?: "ADMIN" | "OPERATOR" | "CUSTOMER") {
  let receivedError: unknown;
  const next: NextFunction = (error) => {
    receivedError = error;
  };

  authorizeRoles("ADMIN")(
    { authUser: role ? { id: "user-1", role } : undefined } as Request,
    {} as Response,
    next,
  );

  return receivedError;
}

test("allows a user whose verified role is authorized", () => {
  assert.equal(runAuthorization("ADMIN"), undefined);
});

test("rejects other authenticated roles with 403", () => {
  const error = runAuthorization("OPERATOR");

  assert.ok(error instanceof AppError);
  assert.equal(error.statusCode, 403);
});

test("rejects requests without an authenticated user with 401", () => {
  const error = runAuthorization();

  assert.ok(error instanceof AppError);
  assert.equal(error.statusCode, 401);
});
