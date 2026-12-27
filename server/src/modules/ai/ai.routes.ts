import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateRequest } from "../../middleware/validate-request.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import { assistantMessageController } from "./ai.controller.js";
import { limitAiChatRequests } from "./ai-rate-limit.js";
import { assistantMessageSchema } from "./ai.validation.js";

export function createAiRouter(auth: BetterAuthInstance): Router {
  const router = Router();
  router.post(
    "/chat",
    authenticate(auth),
    limitAiChatRequests,
    validateRequest(assistantMessageSchema),
    assistantMessageController,
  );
  return router;
}
