import cors from "cors";
import express from "express";
import helmetImport from "helmet";
import type { RequestHandler } from "express";

const helmet = helmetImport as unknown as (
  options?: Record<string, unknown>
) => RequestHandler;
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { authenticate } from "./middleware/authenticate.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFound } from "./middleware/not-found.js";
import { validateRequest } from "./middleware/validate-request.js";
import type { BetterAuthInstance } from "./modules/auth/auth.js";
import { createCategoriesRouter } from "./modules/categories/categories.routes.js";
import { createAdminAreasRouter, createAreasRouter } from "./modules/areas/areas.routes.js";
import { createLocationsRouter } from "./modules/locations/locations.routes.js";
import { createAiRouter } from "./modules/ai/ai.routes.js";
import { createAdminRouter } from "./modules/admin/admin.routes.js";
import { createNotificationsRouter } from "./modules/notifications/notifications.routes.js";
import { verifyStripePaymentController } from "./modules/payments/payments.controller.js";
import { createPaymentsRouter } from "./modules/payments/payments.routes.js";
import { verifyStripePaymentSchema } from "./modules/payments/payments.validation.js";
import { stripeWebhookController } from "./modules/payments/stripe-webhook.controller.js";
import { createRecyclingRouter } from "./modules/recycling/recycling.routes.js";
import { createRequestsRouter } from "./modules/requests/requests.routes.js";
import { createUploadsRouter } from "./modules/uploads/uploads.routes.js";
import { registerAuthRoutes } from "./routes/auth.routes.js";
import { createUsersRouter } from "./routes/users.routes.js";

export function createApp(auth: BetterAuthInstance) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-XSRF-Token", "Accept"],
      optionsSuccessStatus: 204,
    }),
  );

  app.get("/", (_request, response) => {
    response.json({
      service: "EcoCollect API",
      status: "running",
      health: "/api/health",
    });
  });

  registerAuthRoutes(app, auth);

  // Stripe webhook MUST receive the unmodified raw body before express.json().
  app.post(
    "/api/payments/webhook",
    express.raw({ type: "application/json", limit: "2mb" }),
    stripeWebhookController,
  );

  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_request, response) => {
    const connected = mongoose.connection.readyState === 1;
    const stripeMode = env.stripeSecretKey
      ? env.stripeSecretKey.includes("_test_")
        ? "test"
        : env.stripeSecretKey.includes("_live_")
          ? "live"
          : "unknown"
      : "missing";

    response.status(connected ? 200 : 503).json({
      status: connected ? "ok" : "unavailable",
      database: connected ? "connected" : "disconnected",
      stripeConfigured: Boolean(env.stripeSecretKey),
      stripeMode,
    });
  });

  app.use("/api/v1/categories", createCategoriesRouter(auth));
  app.use("/api/v1/admin", createAdminRouter(auth));
  app.use("/api/v1/areas", createAreasRouter(auth));
  app.use("/api/areas", createAreasRouter(auth));
  app.use("/api/admin/areas", createAdminAreasRouter(auth));
  app.use("/api/v1/locations", createLocationsRouter());
  app.use("/api/locations", createLocationsRouter());
  app.use("/api/v1/requests", createRequestsRouter(auth));
  app.use("/api/v1/uploads", createUploadsRouter(auth));
  app.post(
    "/api/payments/verify",
    authenticate(auth),
    validateRequest(verifyStripePaymentSchema),
    verifyStripePaymentController,
  );
  app.use("/api/v1/payments", createPaymentsRouter(auth));
  app.use("/api/v1/recycling", createRecyclingRouter(auth));
  app.use("/api/v1/notifications", createNotificationsRouter(auth));
  app.use("/api/v1/ai", createAiRouter(auth));
  app.use("/api/v1/users", createUsersRouter(auth));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
