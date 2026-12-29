import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorizeRoles } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validate-request.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import {
  getPaymentController,
  listPaymentsController,
  updatePaymentStatusController,
  createRequestCheckoutController,
  verifyStripePaymentController,
} from "./payments.controller.js";
import {
  paymentIdSchema,
  paymentListSchema,
  updatePaymentStatusSchema,
  verifyStripePaymentSchema,
  requestCheckoutSchema,
} from "./payments.validation.js";

export function createPaymentsRouter(auth: BetterAuthInstance): Router {
  const router = Router();

  router.post(
    "/verify",
    authenticate(auth),
    validateRequest(verifyStripePaymentSchema),
    verifyStripePaymentController,
  );
  router.use(authenticate(auth), authorizeRoles("ADMIN", "CUSTOMER"));
  router.post(
    "/request/checkout",
    authorizeRoles("CUSTOMER"),
    validateRequest(requestCheckoutSchema),
    createRequestCheckoutController,
  );
  router.get("/", validateRequest(paymentListSchema, "query"), listPaymentsController);
  router.patch(
    "/:id/status",
    authorizeRoles("ADMIN"),
    validateRequest(paymentIdSchema, "params"),
    validateRequest(updatePaymentStatusSchema),
    updatePaymentStatusController,
  );
  router.get(
    "/:id",
    validateRequest(paymentIdSchema, "params"),
    getPaymentController,
  );

  return router;
}
