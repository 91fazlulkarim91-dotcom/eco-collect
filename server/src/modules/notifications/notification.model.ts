import mongoose, { type Model } from "mongoose";

const { Schema } = mongoose;

export interface NotificationRecord {
  userId: string;
  type: "REQUEST" | "PAYMENT" | "RECYCLING";
  title: string;
  message: string;
  resourceId?: string;
  readAt?: Date;
}

const notificationSchema = new Schema<NotificationRecord>(
  {
    userId: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: ["REQUEST", "PAYMENT", "RECYCLING"],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    resourceId: { type: String, trim: true, maxlength: 100 },
    readAt: { type: Date },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });

export const Notification =
  (mongoose.models.Notification as Model<NotificationRecord> | undefined) ??
  mongoose.model<NotificationRecord>("Notification", notificationSchema, "notifications");
