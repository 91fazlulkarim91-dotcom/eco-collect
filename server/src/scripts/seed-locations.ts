import "dotenv/config";
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import { AdministrativeLocation } from "../modules/locations/location.model.js";
import { connectDatabase } from "../config/database.js";

type SourceLocation = {
  id: string;
  name: { en: string; local: string; slug: string };
  parent: { id: string } | null;
  ancestors: { id: string; name: { en: string; local: string } }[];
};

type LocationDocument = {
  code: string;
  level: "division" | "district" | "upazila";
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
};

async function readDataset(file: string): Promise<SourceLocation[]> {
  const source = await readFile(new URL(`../modules/locations/data/${file}`, import.meta.url), "utf8");
  const value: unknown = JSON.parse(source);
  if (!Array.isArray(value)) throw new Error(`${file} must contain a JSON array.`);
  return value as SourceLocation[];
}

async function seedLocations() {
  try {
    const [divisions, districts, upazilas] = await Promise.all([
      readDataset("divisions.json"),
      readDataset("districts.json"),
      readDataset("upazilas.json"),
    ]);
    if (divisions.length !== 8 || districts.length !== 64 || upazilas.length !== 495) {
      throw new Error(`Dataset totals were ${divisions.length} divisions, ${districts.length} districts, and ${upazilas.length} Upazilas; expected 8, 64, and 495.`);
    }

    const documents: LocationDocument[] = [];
    for (const division of divisions) {
      documents.push({
        code: division.id,
        level: "division",
        name: division.name.en,
        nameBn: division.name.local,
        slug: division.name.slug,
      });
    }
    for (const district of districts) {
      const division = district.ancestors[0];
      if (!district.parent || !division) throw new Error(`District ${district.id} is missing a parent division.`);
      documents.push({
        code: district.id,
        level: "district",
        name: district.name.en,
        nameBn: district.name.local,
        slug: district.name.slug,
        parentCode: district.parent.id,
        divisionCode: division.id,
        divisionName: division.name.en,
        divisionNameBn: division.name.local,
        districtCode: district.id,
        districtName: district.name.en,
        districtNameBn: district.name.local,
      });
    }
    for (const upazila of upazilas) {
      const division = upazila.ancestors[0];
      const district = upazila.ancestors[1];
      if (!upazila.parent || !division || !district) throw new Error(`Upazila ${upazila.id} is missing its division or district parent.`);
      documents.push({
        code: upazila.id,
        level: "upazila",
        name: upazila.name.en,
        nameBn: upazila.name.local,
        slug: upazila.name.slug,
        parentCode: upazila.parent.id,
        divisionCode: division.id,
        divisionName: division.name.en,
        divisionNameBn: division.name.local,
        districtCode: upazila.parent.id,
        districtName: district.name.en,
        districtNameBn: district.name.local,
        upazilaCode: upazila.id,
        upazilaName: upazila.name.en,
        upazilaNameBn: upazila.name.local,
      });
    }
    if (new Set(documents.map((location) => location.code)).size !== documents.length) {
      throw new Error("Dataset contains duplicate administrative location codes.");
    }

    await connectDatabase();
    await AdministrativeLocation.init();
    const now = new Date();
    const result = await AdministrativeLocation.bulkWrite(
      documents.map((location) => ({
        updateOne: {
          filter: { code: location.code },
          update: { $setOnInsert: { ...location, createdAt: now, updatedAt: now } },
          upsert: true,
        },
      })),
      { ordered: false, timestamps: false },
    );
    console.info(`Location seed complete: ${result.upsertedCount} inserted, ${result.matchedCount} existing locations skipped (8 divisions, 64 districts, 495 Upazilas).`);
  } finally {
    await mongoose.disconnect();
  }
}

void seedLocations().catch((error: unknown) => {
  console.error("Location seed failed:", error instanceof Error ? error.message : "Unknown database error.");
  process.exitCode = 1;
});
