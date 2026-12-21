import cors from "cors";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFound } from "./middleware/not-found.js";
import type { BetterAuthInstance } from "./modules/auth/auth.js";
import { registerAuthRoutes } from "./routes/auth.routes.js";
import { createUsersRouter } from "./routes/users.routes.js";

export function createApp(auth: BetterAuthInstance) {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin, credentials: true }));

  registerAuthRoutes(app, auth);

  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_request, response) => {
    const connected = mongoose.connection.readyState === 1;

    response.status(connected ? 200 : 503).json({
      status: connected ? "ok" : "unavailable",
      database: connected ? "connected" : "disconnected",
    });
  });

  app.use("/api/v1/users", createUsersRouter(auth));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
