import mongoose, { type Model } from "mongoose";

const { Schema } = mongoose;

export interface AreaRecord {
  name: string;
  slug: string;
  description?: string;
  city: string;
  district: string;
  postalCodes: string[];
  isActive: boolean;
}

const areaSchema = new Schema<AreaRecord>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 120,
    },
    description: { type: String, trim: true, maxlength: 500 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    district: { type: String, required: true, trim: true, maxlength: 100 },
    postalCodes: {
      type: [String],
      required: true,
      default: [],
      validate: {
        validator: (values: string[]) =>
          values.every((value) => /^\d{3,10}$/.test(value)),
        message: "Postal codes must contain 3 to 10 digits.",
      },
    },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true },
);

areaSchema.index({ isActive: 1, city: 1, district: 1 });

export const Area =
  (mongoose.models.Area as Model<AreaRecord> | undefined) ??
  mongoose.model<AreaRecord>("Area", areaSchema, "areas");
