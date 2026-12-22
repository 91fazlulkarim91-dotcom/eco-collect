import express, { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorizeRoles } from "../../middleware/authorize.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import { uploadWasteImageController } from "./uploads.controller.js";

export function createUploadsRouter(auth: BetterAuthInstance): Router {
  const router = Router();

  router.post(
    "/waste-image",
    authenticate(auth),
    authorizeRoles("CUSTOMER"),
    express.raw({ type: "image/*", limit: "5mb" }),
    uploadWasteImageController,
  );

  return router;
}
