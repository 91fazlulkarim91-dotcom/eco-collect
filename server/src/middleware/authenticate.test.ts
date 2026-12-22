import assert from "node:assert/strict";
import test from "node:test";
import type { NextFunction, Request, Response } from "express";
import type { BetterAuthInstance } from "../modules/auth/auth.js";
import { AppError } from "../utils/app-error.js";
import { authenticate } from "./authenticate.js";

function createAuth(payload: unknown, user: unknown) {
  const verifiedTokens: string[] = [];

  const auth = {
    api: {
      verifyJWT: async ({ body }: { body: { token: string } }) => {
        verifiedTokens.push(body.token);
        return { payload };
      },
    },
    $context: Promise.resolve({
      internalAdapter: {
        findUserById: async () => user,
      },
    }),
  } as unknown as BetterAuthInstance;

  return { auth, verifiedTokens };
}

async function runAuthentication(
  auth: BetterAuthInstance,
  authorization?: string,
) {
  let receivedError: unknown;
  const request = {
    get: () => authorization,
    authUser: undefined,
  } as unknown as Request;
  const next: NextFunction = (error) => {
    receivedError = error;
  };

  await authenticate(auth)(request, {} as Response, next);

  return { error: receivedError, authUser: request.authUser };
}

test("rejects a token without a verified payload", async () => {
  const { auth } = createAuth(null, null);
  const result = await runAuthentication(auth, "Bearer invalid");

  assert.ok(result.error instanceof AppError);
  assert.equal(result.error.statusCode, 401);
});

test("rejects a JWT whose role is stale against the current user record", async () => {
  const { auth } = createAuth(
    { sub: "user-1", role: "CUSTOMER" },
    { id: "user-1", role: "ADMIN" },
  );
  const result = await runAuthentication(auth, "Bearer signed-token");

  assert.ok(result.error instanceof AppError);
  assert.equal(result.error.statusCode, 401);
});

test("uses the current database role after validating the JWT role", async () => {
  const { auth, verifiedTokens } = createAuth(
    { sub: "user-1", role: "OPERATOR" },
    { id: "user-1", role: "OPERATOR" },
  );
  const result = await runAuthentication(auth, "Bearer signed-token");

  assert.equal(result.error, undefined);
  assert.deepEqual(result.authUser, { id: "user-1", role: "OPERATOR" });
  assert.deepEqual(verifiedTokens, ["signed-token"]);
});

test("blocks deactivated accounts even with an otherwise valid JWT", async () => {
  const { auth } = createAuth(
    { sub: "operator-1", role: "OPERATOR" },
    { id: "operator-1", role: "OPERATOR", isActive: false },
  );
  const result = await runAuthentication(auth, "Bearer signed-token");

  assert.ok(result.error instanceof AppError);
  assert.equal(result.error.statusCode, 403);
  assert.equal(result.authUser, undefined);
});
