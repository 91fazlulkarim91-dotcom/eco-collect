import mongoose, { type Model } from "mongoose";

const { Schema } = mongoose;

export type AdministrativeLevel = "division" | "district" | "upazila";

export interface AdministrativeLocationRecord {
  code: string;
  level: AdministrativeLevel;
  name: string;
  nameBn: string;
  slug: string;
  parentCode?: string;
  divisionCode?: string;
  divisionName?: string;
  divisionNameBn?: string;
  districtCode?: string;
  districtName?: string;
  districtNameBn?: string;
  upazilaCode?: string;
  upazilaName?: string;
  upazilaNameBn?: string;
}

const locationSchema = new Schema<AdministrativeLocationRecord>(
  {
    code: { type: String, required: true, trim: true, uppercase: true },
    level: { type: String, enum: ["division", "district", "upazila"], required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    nameBn: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 140 },
    parentCode: { type: String, trim: true, uppercase: true },
    divisionCode: { type: String, trim: true, uppercase: true },
    divisionName: { type: String, trim: true, maxlength: 120 },
    divisionNameBn: { type: String, trim: true, maxlength: 120 },
    districtCode: { type: String, trim: true, uppercase: true },
    districtName: { type: String, trim: true, maxlength: 120 },
    districtNameBn: { type: String, trim: true, maxlength: 120 },
    upazilaCode: { type: String, trim: true, uppercase: true },
    upazilaName: { type: String, trim: true, maxlength: 120 },
    upazilaNameBn: { type: String, trim: true, maxlength: 120 },
  },
  { timestamps: true, versionKey: false },
);

locationSchema.index({ code: 1 }, { unique: true });
locationSchema.index({ level: 1, parentCode: 1, name: 1 });
locationSchema.index({ divisionCode: 1, districtCode: 1, upazilaName: 1 });

export const AdministrativeLocation =
  (mongoose.models.AdministrativeLocation as Model<AdministrativeLocationRecord> | undefined) ??
  mongoose.model<AdministrativeLocationRecord>(
    "AdministrativeLocation",
    locationSchema,
    "administrative_locations",
  );
