import type { RequestHandler } from "express";
import { AppError } from "../utils/app-error.js";
import type { BetterAuthInstance } from "../modules/auth/auth.js";
import { isUserRole } from "../modules/users/user-role.js";

export function authenticate(auth: BetterAuthInstance): RequestHandler {
  return async (request, _response, next) => {
    const token = request.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];

    if (!token) {
      next(new AppError(401, "UNAUTHENTICATED", "A valid bearer token is required."));
      return;
    }

    const result = await auth.api.verifyJWT({ body: { token } });
    const payload = result.payload;

    if (
      !payload ||
      typeof payload.sub !== "string" ||
      !isUserRole(payload.role)
    ) {
      next(new AppError(401, "UNAUTHENTICATED", "The bearer token is invalid."));
      return;
    }

    request.authUser = {
      id: payload.sub,
      role: payload.role,
    };

    next();
  };
}
