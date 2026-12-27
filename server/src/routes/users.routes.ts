import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import { validateRequest } from "../middleware/validate-request.js";
import type { BetterAuthInstance } from "../modules/auth/auth.js";
import { createOperatorSchema } from "../modules/users/operator.validation.js";
import { createOperatorController } from "../modules/users/operators.controller.js";
import {
  getCurrentUserController,
  getCustomerDashboardSummaryController,
  getCustomerProfileController,
  updateCustomerProfileController,
  updateCustomerStatusController,
} from "../modules/users/users.controller.js";
import {
  getUserController,
  listUsersController,
  updateOperatorController,
  updateOperatorStatusController,
} from "../modules/users/users.controller.js";
import {
  updateOperatorSchema,
  updateOperatorStatusSchema,
  updateCustomerProfileSchema,
  userIdSchema,
  userListSchema,
} from "../modules/users/users.validation.js";

export function createUsersRouter(auth: BetterAuthInstance): Router {
  const router = Router();

  router.get("/me", authenticate(auth), getCurrentUserController);
  router.get(
    "/me/profile",
    authenticate(auth),
    authorizeRoles("CUSTOMER"),
    getCustomerProfileController(auth),
  );
  router.patch(
    "/me/profile",
    authenticate(auth),
    authorizeRoles("CUSTOMER"),
    validateRequest(updateCustomerProfileSchema),
    updateCustomerProfileController(auth),
  );
  router.get(
    "/me/summary",
    authenticate(auth),
    authorizeRoles("CUSTOMER"),
    getCustomerDashboardSummaryController,
  );
  router.get(
    "/manage",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(userListSchema, "query"),
    listUsersController(auth),
  );
  router.get(
    "/manage/:id",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(userIdSchema, "params"),
    getUserController(auth),
  );
  router.patch(
    "/manage/:id",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(userIdSchema, "params"),
    validateRequest(updateOperatorSchema),
    updateOperatorController(auth),
  );
  router.patch(
    "/manage/:id/status",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(userIdSchema, "params"),
    validateRequest(updateOperatorStatusSchema),
    updateOperatorStatusController(auth),
  );
  router.patch(
    "/manage/customers/:id/status",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(userIdSchema, "params"),
    validateRequest(updateOperatorStatusSchema),
    updateCustomerStatusController(auth),
  );
  router.post(
    "/operators",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(createOperatorSchema),
    createOperatorController(auth),
  );

  return router;
}
