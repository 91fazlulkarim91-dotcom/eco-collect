import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import type { BetterAuthInstance } from "../modules/auth/auth.js";
import { getCurrentUserController } from "../modules/users/users.controller.js";

export function createUsersRouter(auth: BetterAuthInstance): Router {
  const router = Router();

  router.get("/me", authenticate(auth), getCurrentUserController);

  return router;
}
