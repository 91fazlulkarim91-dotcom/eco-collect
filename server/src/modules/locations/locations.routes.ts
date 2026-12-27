import { Router } from "express";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  districtsController,
  divisionsController,
  upazilasController,
} from "./locations.controller.js";
import { districtsQuerySchema, upazilasQuerySchema } from "./locations.validation.js";

export function createLocationsRouter(): Router {
  const router = Router();
  router.get("/divisions", divisionsController);
  router.get("/districts", validateRequest(districtsQuerySchema, "query"), districtsController);
  router.get("/upazilas", validateRequest(upazilasQuerySchema, "query"), upazilasController);
  return router;
}
