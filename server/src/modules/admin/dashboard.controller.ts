import type { RequestHandler } from "express";
import { asyncHandler } from "../../utils/async-handler.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import { getAdminDashboardSummary } from "./dashboard.service.js";

export function adminDashboardSummaryController(
  auth: BetterAuthInstance,
): RequestHandler {
  return asyncHandler(async (_request, response) => {
    const summary = await getAdminDashboardSummary(auth);
    response.status(200).json({ data: summary });
  });
}
