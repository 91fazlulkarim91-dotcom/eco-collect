import mongoose, { type Model, type Types } from "mongoose";

const { Schema } = mongoose;

export const requestStatuses = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "PENDING",
  "ASSIGNED",
  "ACCEPTED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "REJECTED",
] as const;

export type RequestStatus = (typeof requestStatuses)[number];
export type RequestUnit = "KG" | "BAG" | "PIECE";
export type PickupTimeSlot = "09:00-12:00" | "12:00-15:00" | "15:00-18:00";

export interface RequestItemSnapshot {
  categoryId: Types.ObjectId;
  categorySnapshot: {
    name: string;
    unit: RequestUnit;
    unitPrice: number;
  };
  quantityKg: number;
  estimatedFee: number;
  description?: string;
  imageUrl?: string;
}

export interface ActualRequestItem {
  categoryId: Types.ObjectId;
  categoryName: string;
  quantityKg: number;
}

export interface RequestRecord {
  requestNumber: string;
  submissionKey?: string;
  customerId: string;
  customerName: string;
  categoryId: Types.ObjectId;
  areaId: Types.ObjectId;
  assignedOperatorId?: string;
  categorySnapshot: {
    name: string;
    unit: RequestUnit;
    unitPrice: number;
  };
  quantity: number;
  totalPrice: number;
  status: RequestStatus;
  address: string;
  notes?: string;
  rejectionReason?: string;
  requestedPickupAt: Date;
  timeSlot?: PickupTimeSlot;
  items?: RequestItemSnapshot[];
  actualItems?: ActualRequestItem[];
  actualWeight?: number;
  areaSnapshot?: {
    name: string;
    nameBn?: string;
    city: string;
    district: string;
    districtBn?: string;
    division?: string;
    upazila?: string;
    upazilaNameBn?: string;
  };
  statusHistory: {
    status: RequestStatus;
    actorId: string;
    note?: string;
    changedAt: Date;
  }[];
}

const requestSchema = new Schema<RequestRecord>(
  {
    requestNumber: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      index: true,
    },
    submissionKey: { type: String, trim: true, maxlength: 64 },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true, trim: true, maxlength: 100 },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    areaId: { type: Schema.Types.ObjectId, ref: "Area", required: true },
    assignedOperatorId: { type: String, index: true },
    categorySnapshot: {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      unit: { type: String, enum: ["KG", "BAG", "PIECE"], required: true },
      unitPrice: { type: Number, min: 0, required: true },
    },
    quantity: { type: Number, min: 0.01, required: true },
    totalPrice: { type: Number, min: 0, required: true },
    status: {
      type: String,
      enum: requestStatuses,
      required: true,
      default: "PENDING",
      index: true,
    },
    address: { type: String, required: true, trim: true, maxlength: 500 },
    notes: { type: String, trim: true, maxlength: 1000 },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    requestedPickupAt: { type: Date, required: true, index: true },
    timeSlot: {
      type: String,
      enum: ["09:00-12:00", "12:00-15:00", "15:00-18:00"],
    },
    items: {
      type: [
        new Schema(
          {
            categoryId: {
              type: Schema.Types.ObjectId,
              ref: "Category",
              required: true,
            },
            categorySnapshot: {
              name: { type: String, required: true, trim: true, maxlength: 80 },
              unit: { type: String, enum: ["KG", "BAG", "PIECE"], required: true },
              unitPrice: { type: Number, min: 0, required: true },
            },
            quantityKg: { type: Number, min: 0.01, required: true },
            estimatedFee: { type: Number, min: 0, required: true },
            description: { type: String, trim: true, maxlength: 500 },
            imageUrl: { type: String, trim: true, maxlength: 2048 },
          },
          { _id: false },
        ),
      ],
      default: undefined,
    },
    actualItems: {
      type: [
        new Schema(
          {
            categoryId: {
              type: Schema.Types.ObjectId,
              ref: "Category",
              required: true,
            },
            categoryName: { type: String, required: true, trim: true, maxlength: 80 },
            quantityKg: { type: Number, min: 0, max: 100_000, required: true },
          },
          { _id: false },
        ),
      ],
      default: undefined,
    },
    actualWeight: { type: Number, min: 0, max: 1_000_000, default: undefined },
    areaSnapshot: {
      name: { type: String, trim: true, maxlength: 100 },
      nameBn: { type: String, trim: true, maxlength: 120 },
      city: { type: String, trim: true, maxlength: 100 },
      district: { type: String, trim: true, maxlength: 100 },
      districtBn: { type: String, trim: true, maxlength: 120 },
      division: { type: String, trim: true, maxlength: 100 },
      upazila: { type: String, trim: true, maxlength: 120 },
      upazilaNameBn: { type: String, trim: true, maxlength: 120 },
    },
    statusHistory: {
      type: [
        new Schema(
          {
            status: { type: String, enum: requestStatuses, required: true },
            actorId: { type: String, required: true },
            note: { type: String, trim: true, maxlength: 500 },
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

requestSchema.pre("validate", function () {
  if (!this.requestNumber) {
    this.requestNumber = `EC-${this._id.toString().toUpperCase()}`;
  }
});

requestSchema.index({ customerId: 1, createdAt: -1 });
requestSchema.index(
  { customerId: 1, submissionKey: 1 },
  { unique: true, partialFilterExpression: { submissionKey: { $type: "string" } } },
);
requestSchema.index({ assignedOperatorId: 1, status: 1, requestedPickupAt: 1 });

export const CollectionRequest =
  (mongoose.models.CollectionRequest as Model<RequestRecord> | undefined) ??
  mongoose.model<RequestRecord>("CollectionRequest", requestSchema, "collection_requests");
