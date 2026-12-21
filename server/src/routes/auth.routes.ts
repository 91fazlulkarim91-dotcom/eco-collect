import { toNodeHandler } from "better-auth/node";
import type { Express } from "express";
import type { BetterAuthInstance } from "../modules/auth/auth.js";

export function registerAuthRoutes(
  app: Express,
  auth: BetterAuthInstance,
): void {
  app.all(["/api/auth", "/api/auth/*path"], toNodeHandler(auth));
}
