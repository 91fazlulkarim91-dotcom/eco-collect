import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorizeRoles } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validate-request.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import {
  createRecyclingController,
  getRecyclingController,
  listRecyclingController,
} from "./recycling.controller.js";
import {
  createRecyclingSchema,
  recyclingIdSchema,
  recyclingListSchema,
} from "./recycling.validation.js";

export function createRecyclingRouter(auth: BetterAuthInstance): Router {
  const router = Router();

  router.use(authenticate(auth));
  router.get("/", validateRequest(recyclingListSchema, "query"), listRecyclingController);
  router.post(
    "/",
    authorizeRoles("ADMIN", "OPERATOR"),
    validateRequest(createRecyclingSchema),
    createRecyclingController,
  );
  router.get(
    "/:id",
    validateRequest(recyclingIdSchema, "params"),
    getRecyclingController,
  );

  return router;
}
