import type { RequestHandler } from "express";
import type Stripe from "stripe";
import { env } from "../../config/env.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { processStripeWebhookEvent } from "./stripe-webhook.service.js";

export const stripeWebhookController: RequestHandler = asyncHandler(
  async (request, response) => {
    const webhookSecret = env.stripeWebhookSecret?.trim();
    if (!webhookSecret) {
      console.error("Missing STRIPE_WEBHOOK_SECRET environment variable.");
      response.status(503).json({
        error: {
          code: "STRIPE_WEBHOOK_NOT_CONFIGURED",
          message: "Stripe webhook handling is not configured on the server.",
        },
      });
      return;
    }

    const signature = request.get("stripe-signature");
    if (!signature) {
      response.status(400).json({
        error: {
          code: "MISSING_STRIPE_SIGNATURE",
          message: "Missing stripe-signature header.",
        },
      });
      return;
    }

    if (!Buffer.isBuffer(request.body)) {
      response.status(400).json({
        error: {
          code: "INVALID_RAW_BODY",
          message: "Expected a raw request body for Stripe webhook verification.",
        },
      });
      return;
    }

    let stripeClient: Stripe;
    try {
      const stripeModule = await import("../../config/stripe.js");
      stripeClient = stripeModule.stripe;
    } catch (error) {
      console.error("Stripe configuration error:", error);
      response.status(503).json({
        error: {
          code: "STRIPE_NOT_CONFIGURED",
          message: "Stripe is not configured on the server.",
        },
      });
      return;
    }

    let event: Stripe.Event;
    try {
      event = stripeClient.webhooks.constructEvent(
        request.body,
        signature,
        webhookSecret,
      );
    } catch (error) {
      console.warn(
        "Rejected invalid Stripe webhook signature:",
        error instanceof Error ? error.message : error,
      );
      response.status(400).json({
        error: {
          code: "INVALID_STRIPE_SIGNATURE",
          message: "Stripe webhook signature verification failed.",
        },
      });
      return;
    }

    const result = await processStripeWebhookEvent(stripeClient, event);
    response.status(200).json({
      received: true,
      status: result.status,
      eventId: event.id,
    });
  },
);
