import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorizeRoles } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validate-request.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import {
  assignRequestController,
  changeRequestStatusController,
  createRequestController,
  getRequestController,
  listRequestsController,
  rejectRequestController,
  recordActualWeightsController,
} from "./requests.controller.js";
import {
  assignRequestSchema,
  actualWeightsSchema,
  createRequestSchema,
  requestIdSchema,
  requestListSchema,
  rejectRequestSchema,
  requestStatusSchema,
} from "./requests.validation.js";

export function createRequestsRouter(auth: BetterAuthInstance): Router {
  const router = Router();

  router.use(authenticate(auth));
  router.get("/", validateRequest(requestListSchema, "query"), listRequestsController);
  router.post(
    "/",
    authorizeRoles("CUSTOMER"),
    validateRequest(createRequestSchema),
    createRequestController(auth),
  );
  router.patch(
    "/:id/assign",
    authorizeRoles("ADMIN"),
    validateRequest(requestIdSchema, "params"),
    validateRequest(assignRequestSchema),
    assignRequestController(auth),
  );
  router.patch(
    "/:id/actual-weights",
    authorizeRoles("OPERATOR"),
    validateRequest(requestIdSchema, "params"),
    validateRequest(actualWeightsSchema),
    recordActualWeightsController,
  );
  router.patch(
    "/:id/reject",
    authorizeRoles("ADMIN"),
    validateRequest(requestIdSchema, "params"),
    validateRequest(rejectRequestSchema),
    rejectRequestController,
  );
  router.patch(
    "/:id/status",
    authorizeRoles("ADMIN", "OPERATOR", "CUSTOMER"),
    validateRequest(requestIdSchema, "params"),
    validateRequest(requestStatusSchema),
    changeRequestStatusController,
  );
  router.get(
    "/:id",
    validateRequest(requestIdSchema, "params"),
    getRequestController,
  );

  return router;
}
