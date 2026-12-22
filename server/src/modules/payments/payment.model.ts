import mongoose, { type Model, type Types } from "mongoose";

const { Schema } = mongoose;

export const paymentStatuses = [
  "UNPAID",
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
  "CANCELLED",
] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];

export interface PaymentRecord {
  requestId: Types.ObjectId;
  customerId: string;
  amount: number;
  currency: "BDT";
  status: PaymentStatus;
  method?: "CASH" | "CARD" | "SSL_COMMERZ";
  gatewayReference?: string;
  statusHistory: {
    status: PaymentStatus;
    actorId: string;
    changedAt: Date;
  }[];
}

const paymentSchema = new Schema<PaymentRecord>(
  {
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "CollectionRequest",
      required: true,
      unique: true,
    },
    customerId: { type: String, required: true, index: true },
    amount: { type: Number, min: 0, required: true },
    currency: { type: String, enum: ["BDT"], required: true, default: "BDT" },
    status: {
      type: String,
      enum: paymentStatuses,
      required: true,
      default: "UNPAID",
      index: true,
    },
    method: { type: String, enum: ["CASH", "CARD", "SSL_COMMERZ"] },
    gatewayReference: { type: String, trim: true, maxlength: 200 },
    statusHistory: {
      type: [
        new Schema(
          {
            status: { type: String, enum: paymentStatuses, required: true },
            actorId: { type: String, required: true },
            changedAt: { type: Date, required: true },
          },
          { _id: false },
        ),
      ],
      required: true,
      default: [],
    },
  },
  { timestamps: true },
);

paymentSchema.index({ customerId: 1, createdAt: -1 });

export const Payment =
  (mongoose.models.Payment as Model<PaymentRecord> | undefined) ??
  mongoose.model<PaymentRecord>("Payment", paymentSchema, "payments");
