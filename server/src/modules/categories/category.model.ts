import mongoose, { type Model } from "mongoose";

const { Schema } = mongoose;

export interface CategoryRecord {
  name: string;
  slug: string;
  description: string;
  unit: "KG" | "BAG" | "PIECE";
  unitPrice: number;
  imageUrl?: string;
  acceptedWasteExamples?: string[];
  icon?: string;
  isActive: boolean;
  sortOrder: number;
}

const categorySchema = new Schema<CategoryRecord>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 100,
    },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    unit: {
      type: String,
      enum: ["KG", "BAG", "PIECE"],
      required: true,
      default: "KG",
    },
    unitPrice: { type: Number, min: 0, required: true, default: 0 },
    imageUrl: { type: String, trim: true, maxlength: 2048 },
    acceptedWasteExamples: {
      type: [String],
      default: [],
      validate: [
        (values: string[]) =>
          values.every((value) => value.trim().length > 0 && value.length <= 100),
        "Accepted examples must be non-empty strings up to 100 characters.",
      ],
    },
    icon: { type: String, trim: true, maxlength: 40 },
    isActive: { type: Boolean, required: true, default: true },
    sortOrder: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

categorySchema.index({ isActive: 1, sortOrder: 1, name: 1 });

export const Category =
  (mongoose.models.Category as Model<CategoryRecord> | undefined) ??
  mongoose.model<CategoryRecord>("Category", categorySchema, "categories");
