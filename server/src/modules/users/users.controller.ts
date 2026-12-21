import type { RequestHandler } from "express";
import { AppError } from "../../utils/app-error.js";
import { getCurrentUser } from "./users.service.js";

export const getCurrentUserController: RequestHandler = (
  request,
  response,
  next,
) => {
  if (!request.authUser) {
    next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));
    return;
  }

  response.status(200).json({ data: getCurrentUser(request.authUser) });
};
