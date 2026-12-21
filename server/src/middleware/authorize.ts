import type { RequestHandler } from "express";
import { AppError } from "../utils/app-error.js";
import type { UserRole } from "../modules/users/user-role.js";

export function authorizeRoles(...allowedRoles: UserRole[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.authUser) {
      next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));
      return;
    }

    if (!allowedRoles.includes(request.authUser.role)) {
      next(new AppError(403, "FORBIDDEN", "You do not have permission to access this resource."));
      return;
    }

    next();
  };
}
