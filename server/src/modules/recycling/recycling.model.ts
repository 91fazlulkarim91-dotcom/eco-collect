import mongoose, { type Model, type Types } from "mongoose";

const { Schema } = mongoose;

export interface RecyclingRecord {
  requestId: Types.ObjectId;
  customerId: string;
  operatorId?: string;
  material: string;
  recycledQuantityKg: number;
  co2SavedKg: number;
  recordedBy: string;
  recordedAt: Date;
  notes?: string;
}

const recyclingSchema = new Schema<RecyclingRecord>(
  {
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "CollectionRequest",
      required: true,
      unique: true,
    },
    customerId: { type: String, required: true, index: true },
    operatorId: { type: String, index: true },
    material: { type: String, required: true, trim: true, maxlength: 80 },
    recycledQuantityKg: { type: Number, min: 0.01, required: true },
    co2SavedKg: { type: Number, min: 0, required: true },
    recordedBy: { type: String, required: true },
    recordedAt: { type: Date, required: true, default: Date.now },
    notes: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);

recyclingSchema.index({ customerId: 1, recordedAt: -1 });

export const RecyclingRecordModel =
  (mongoose.models.RecyclingRecord as Model<RecyclingRecord> | undefined) ??
  mongoose.model<RecyclingRecord>("RecyclingRecord", recyclingSchema, "recycling_records");
