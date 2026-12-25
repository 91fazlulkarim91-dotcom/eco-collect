import mongoose, { type Model } from "mongoose";

const { Schema } = mongoose;

export const webhookEventStatuses = [
  "PROCESSING",
  "PROCESSED",
  "IGNORED",
  "FAILED",
] as const;
export type WebhookEventStatus = (typeof webhookEventStatuses)[number];

export interface StripeWebhookEventRecord {
  eventId: string;
  eventType: string;
  status: WebhookEventStatus;
  processedAt?: Date;
  errorMessage?: string;
}

const stripeWebhookEventSchema = new Schema<StripeWebhookEventRecord>(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 255,
    },
    eventType: { type: String, required: true, trim: true, maxlength: 255 },
    status: {
      type: String,
      enum: webhookEventStatuses,
      required: true,
      default: "PROCESSING",
    },
    processedAt: { type: Date },
    errorMessage: { type: String, maxlength: 1000 },
  },
  { timestamps: true },
);

export const StripeWebhookEvent =
  (mongoose.models.StripeWebhookEvent as Model<StripeWebhookEventRecord> | undefined) ??
  mongoose.model<StripeWebhookEventRecord>(
    "StripeWebhookEvent",
    stripeWebhookEventSchema,
    "stripe_webhook_events",
  );
