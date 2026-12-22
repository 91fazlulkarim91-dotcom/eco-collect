import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateRequest } from "../../middleware/validate-request.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import {
  listNotificationsController,
  markAllNotificationsReadController,
  markNotificationReadController,
} from "./notifications.controller.js";
import {
  notificationIdSchema,
  notificationListSchema,
} from "./notifications.validation.js";

export function createNotificationsRouter(auth: BetterAuthInstance): Router {
  const router = Router();

  router.use(authenticate(auth));
  router.get(
    "/",
    validateRequest(notificationListSchema, "query"),
    listNotificationsController,
  );
  router.patch("/read-all", markAllNotificationsReadController);
  router.patch(
    "/:id/read",
    validateRequest(notificationIdSchema, "params"),
    markNotificationReadController,
  );

  return router;
}
