import type { RequestHandler } from "express";
import { AppError } from "../utils/app-error.js";
import type { BetterAuthInstance } from "../modules/auth/auth.js";
import { isUserRole, userRoleSchema } from "../modules/users/user-role.js";

export function authenticate(auth: BetterAuthInstance): RequestHandler {
  return async (request, _response, next) => {
    const token = request.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];

    if (!token) {
      next(new AppError(401, "UNAUTHENTICATED", "A valid bearer token is required."));
      return;
    }

    const { payload } = await auth.api.verifyJWT({ body: { token } });

    if (
      !payload ||
      typeof payload.sub !== "string" ||
      !isUserRole(payload.role)
    ) {
      next(new AppError(401, "UNAUTHENTICATED", "The bearer token is invalid."));
      return;
    }

    const user = await (await auth.$context).internalAdapter.findUserById(
      payload.sub,
    );

    if (!user) {
      next(new AppError(401, "UNAUTHENTICATED", "The bearer token is invalid."));
      return;
    }

    if ("isActive" in user && user.isActive === false) {
      next(new AppError(403, "ACCOUNT_DEACTIVATED", "This account is deactivated."));
      return;
    }

    const currentRole = userRoleSchema.safeParse(
      "role" in user ? user.role : undefined,
    );

    if (!currentRole.success || currentRole.data !== payload.role) {
      next(new AppError(401, "UNAUTHENTICATED", "The bearer token is invalid."));
      return;
    }

    request.authUser = {
      id: user.id,
      role: currentRole.data,
    };

    next();
  };
}
