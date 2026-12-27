import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorizeRoles } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validate-request.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import {
  createAreaController,
  deleteAreaController,
  getAreaController,
  listActiveAreasController,
  listManagedAreasController,
  updateAreaController,
} from "./areas.controller.js";
import {
  areaIdSchema,
  areaListSchema,
  createAreaSchema,
  publicAreaListSchema,
  updateAreaSchema,
} from "./areas.validation.js";

export function createAreasRouter(auth: BetterAuthInstance): Router {
  const router = Router();

  router.get(
    "/active",
    validateRequest(publicAreaListSchema, "query"),
    listActiveAreasController,
  );
  router.get(
    "/",
    validateRequest(publicAreaListSchema, "query"),
    listActiveAreasController,
  );
  router.get(
    "/manage",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(areaListSchema, "query"),
    listManagedAreasController,
  );
  router.post(
    "/",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(createAreaSchema),
    createAreaController,
  );
  router.get(
    "/:id",
    authenticate(auth),
    validateRequest(areaIdSchema, "params"),
    getAreaController,
  );
  router.patch(
    "/:id",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(areaIdSchema, "params"),
    validateRequest(updateAreaSchema),
    updateAreaController,
  );
  router.delete(
    "/:id",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(areaIdSchema, "params"),
    deleteAreaController,
  );

  return router;
}

export function createAdminAreasRouter(auth: BetterAuthInstance): Router {
  const router = Router();
  router.use(authenticate(auth), authorizeRoles("ADMIN"));
  router.get("/", validateRequest(areaListSchema, "query"), listManagedAreasController);
  router.post("/", validateRequest(createAreaSchema), createAreaController);
  router.patch(
    "/:id",
    validateRequest(areaIdSchema, "params"),
    validateRequest(updateAreaSchema),
    updateAreaController,
  );
  router.delete("/:id", validateRequest(areaIdSchema, "params"), deleteAreaController);
  return router;
}
