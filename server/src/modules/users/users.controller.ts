import type { RequestHandler } from "express";
import type { z } from "zod";
import { asyncHandler } from "../../utils/async-handler.js";
import { sendPage } from "../../utils/list-query.js";
import { getValidatedInput } from "../../utils/validated-input.js";
import { getRouteParam } from "../../utils/route-param.js";
import { AppError } from "../../utils/app-error.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import {
  updateCustomerProfileSchema,
  type UserListInput,
} from "./users.validation.js";
import { getCustomerDashboardSummary } from "./customer-dashboard.service.js";
import {
  getCustomerProfile,
  getCurrentUser,
  getUser,
  listUsers,
  setOperatorActive,
  setCustomerActive,
  updateCustomerProfile,
  updateOperator,
} from "./users.service.js";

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

export function getCustomerProfileController(
  auth: BetterAuthInstance,
): RequestHandler {
  return asyncHandler(async (request, response) => {
    const profile = await getCustomerProfile(auth, request.authUser!.id);
    response.status(200).json({ data: profile });
  });
}

export function updateCustomerProfileController(
  auth: BetterAuthInstance,
): RequestHandler {
  return asyncHandler(async (request, response) => {
    const input = getValidatedInput<z.infer<typeof updateCustomerProfileSchema>>(response);
    const profile = await updateCustomerProfile(auth, request.authUser!.id, input);
    response.status(200).json({ data: profile });
  });
}

export const getCustomerDashboardSummaryController: RequestHandler = asyncHandler(
  async (request, response) => {
    const summary = await getCustomerDashboardSummary(request.authUser!.id);
    response.status(200).json({ data: summary });
  },
);

export function listUsersController(auth: BetterAuthInstance): RequestHandler {
  return asyncHandler(async (_request, response) => {
    const input = getValidatedInput<UserListInput>(response);
    const result = await listUsers(auth, input);
    sendPage(response, result.rows, result.total, result.page, result.limit);
  });
}

export function getUserController(auth: BetterAuthInstance): RequestHandler {
  return asyncHandler(async (request, response) => {
    const user = await getUser(auth, getRouteParam(request, "id"));
    response.status(200).json({ data: user });
  });
}

export function updateOperatorController(auth: BetterAuthInstance): RequestHandler {
  return asyncHandler(async (request, response) => {
    const input = getValidatedInput<{ name: string }>(response);
    const user = await updateOperator(auth, getRouteParam(request, "id"), input);
    response.status(200).json({ data: user });
  });
}

export function updateOperatorStatusController(
  auth: BetterAuthInstance,
): RequestHandler {
  return asyncHandler(async (request, response) => {
    const input = getValidatedInput<{ isActive: boolean }>(response);
    const user = await setOperatorActive(
      auth,
      getRouteParam(request, "id"),
      input.isActive,
    );
    response.status(200).json({ data: user });
  });
}

export function updateCustomerStatusController(
  auth: BetterAuthInstance,
): RequestHandler {
  return asyncHandler(async (request, response) => {
    const input = getValidatedInput<{ isActive: boolean }>(response);
    const user = await setCustomerActive(
      auth,
      getRouteParam(request, "id"),
      input.isActive,
    );
    response.status(200).json({ data: user });
  });
}
