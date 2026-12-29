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

export const paymentMethods = ["CASH", "CARD", "SSL_COMMERZ", "STRIPE"] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export const paymentTypes = ["REQUEST", "SUBSCRIPTION"] as const;
export type PaymentType = (typeof paymentTypes)[number];

export interface PaymentRecord {
  requestId?: Types.ObjectId;
  customerId: string;
  userId?: string;
  paymentType?: PaymentType;
  amount: number;
  amountTotal?: number;
  currency: string;
  status: PaymentStatus;
  paymentStatus?: string;
  method?: PaymentMethod;
  gatewayReference?: string;
  sessionId?: string;
  invoiceId?: string;
  stripeEventId?: string;
  customerEmail?: string;
  paymentIntent?: string;
  subscriptionId?: string;
  paidAt?: Date;
  statusHistory: {
    status: PaymentStatus;
    actorId: string;
    changedAt: Date;
  }[];
  createdAt?: Date;
  updatedAt?: Date;
}

const paymentSchema = new Schema<PaymentRecord>(
  {
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "CollectionRequest",
      required: false,
    },
    customerId: { type: String, required: true, index: true },
    userId: { type: String, index: true },
    paymentType: {
      type: String,
      enum: paymentTypes,
      default: "REQUEST",
      index: true,
    },
    amount: { type: Number, min: 0, required: true },
    amountTotal: { type: Number, min: 0 },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      minlength: 3,
      maxlength: 10,
      required: true,
      default: "BDT",
    },
    status: {
      type: String,
      enum: paymentStatuses,
      required: true,
      default: "UNPAID",
      index: true,
    },
    paymentStatus: { type: String, trim: true, maxlength: 50 },
    method: { type: String, enum: paymentMethods },
    gatewayReference: { type: String, trim: true, maxlength: 200 },
    sessionId: { type: String, trim: true, maxlength: 255 },
    invoiceId: { type: String, trim: true, maxlength: 255 },
    stripeEventId: { type: String, trim: true, maxlength: 255 },
    customerEmail: { type: String, trim: true, lowercase: true, maxlength: 320 },
    paymentIntent: { type: String, trim: true, maxlength: 255 },
    subscriptionId: { type: String, trim: true, maxlength: 255, index: true },
    paidAt: { type: Date },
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

paymentSchema.index(
  { requestId: 1 },
  { unique: true, partialFilterExpression: { requestId: { $type: "objectId" } } },
);
paymentSchema.index(
  { sessionId: 1 },
  { unique: true, partialFilterExpression: { sessionId: { $type: "string" } } },
);
paymentSchema.index(
  { invoiceId: 1 },
  { unique: true, partialFilterExpression: { invoiceId: { $type: "string" } } },
);
paymentSchema.index(
  { paymentIntent: 1 },
  { unique: true, partialFilterExpression: { paymentIntent: { $type: "string" } } },
);
paymentSchema.index({ customerId: 1, createdAt: -1 });

export const Payment =
  (mongoose.models.Payment as Model<PaymentRecord> | undefined) ??
  mongoose.model<PaymentRecord>("Payment", paymentSchema, "payments");
