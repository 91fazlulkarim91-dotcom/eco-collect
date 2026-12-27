import mongoose from "mongoose";
import { connectDatabase } from "../config/database.js";
import { Area } from "../modules/areas/area.model.js";

const demoAreas = [
  ["Agrabad", "agrabad"],
  ["GEC Circle", "gec-circle"],
  ["Nasirabad", "nasirabad"],
  ["Khulshi", "khulshi"],
  ["Panchlaish", "panchlaish"],
  ["Halishahar", "halishahar"],
  ["Bakalia", "bakalia"],
  ["Muradpur", "muradpur"],
  ["Chandgaon", "chandgaon"],
  ["Patenga", "patenga"],
  ["Kotwali", "kotwali"],
  ["Double Mooring", "double-mooring"],
] as const;

async function seedAreas() {
  let inserted = 0;
  let skipped = 0;

  try {
    await connectDatabase();

    for (const [name, slug] of demoAreas) {
      const existing = await Area.findOne({
        $or: [{ slug }, { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }],
      }).select("_id").lean();

      if (existing) {
        skipped += 1;
        continue;
      }

      await Area.create({
        name,
        slug,
        city: "Chattogram",
        district: "Chattogram",
        description: "Demo service area for assignment and testing only. This does not confirm real-world pickup coverage.",
        postalCodes: [],
        isActive: true,
      });
      inserted += 1;
    }

    console.info(`Area seed complete: ${inserted} inserted, ${skipped} existing areas skipped.`);
  } finally {
    await mongoose.disconnect();
  }
}

void seedAreas().catch((error: unknown) => {
  console.error("Area seed failed:", error instanceof Error ? error.message : "Unknown database error.");
  process.exitCode = 1;
});
