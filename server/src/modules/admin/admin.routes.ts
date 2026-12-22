import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorizeRoles } from "../../middleware/authorize.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import { adminDashboardSummaryController } from "./dashboard.controller.js";

export function createAdminRouter(auth: BetterAuthInstance): Router {
  const router = Router();
  router.use(authenticate(auth), authorizeRoles("ADMIN"));
  router.get("/dashboard/summary", adminDashboardSummaryController(auth));
  return router;
}
