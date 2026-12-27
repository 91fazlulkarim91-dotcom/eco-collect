import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorizeRoles } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validate-request.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import {
  createCategoryController,
  deleteCategoryController,
  getCategoryController,
  listActiveCategoriesController,
  listManagedCategoriesController,
  updateCategoryController,
} from "./categories.controller.js";
import {
  categoryIdSchema,
  categoryListSchema,
  createCategorySchema,
  publicCategoryListSchema,
  updateCategorySchema,
} from "./categories.validation.js";

export function createCategoriesRouter(auth: BetterAuthInstance): Router {
  const router = Router();

  router.get(
    "/",
    validateRequest(publicCategoryListSchema, "query"),
    listActiveCategoriesController,
  );
  router.get(
    "/manage",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(categoryListSchema, "query"),
    listManagedCategoriesController,
  );
  router.post(
    "/",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(createCategorySchema),
    createCategoryController,
  );
  router.get(
    "/:id",
    authenticate(auth),
    validateRequest(categoryIdSchema, "params"),
    getCategoryController,
  );
  router.patch(
    "/:id",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(categoryIdSchema, "params"),
    validateRequest(updateCategorySchema),
    updateCategoryController,
  );
  router.delete(
    "/:id",
    authenticate(auth),
    authorizeRoles("ADMIN"),
    validateRequest(categoryIdSchema, "params"),
    deleteCategoryController,
  );

  return router;
}
