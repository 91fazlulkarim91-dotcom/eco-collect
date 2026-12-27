import mongoose from "mongoose";
import { connectDatabase } from "../config/database.js";
import { Category } from "../modules/categories/category.model.js";

const categories = [
  ["Plastic Waste", "plastic-waste", "Collection and recycling of plastic bottles, containers, packaging, and other recyclable plastic materials.", ["PET bottles", "Plastic containers", "Plastic packaging"], 15, "plastic"],
  ["Paper & Cardboard", "paper-cardboard", "Collection of recyclable paper products and cardboard materials.", ["Newspapers", "Books", "Cartons", "Cardboard boxes"], 8, "paper"],
  ["Organic Waste", "organic-waste", "Collection of biodegradable household and commercial organic waste.", ["Vegetable peels", "Fruit waste", "Food scraps"], 5, "organic"],
  ["Glass Waste", "glass-waste", "Collection of recyclable glass materials.", ["Glass bottles", "Jars", "Glass containers"], 6, "glass"],
  ["Metal Waste", "metal-waste", "Collection of recyclable metal materials.", ["Aluminum cans", "Iron scraps", "Steel containers"], 25, "metal"],
  ["Electronic Waste (E-Waste)", "electronic-waste", "Responsible collection and handling of discarded electronic equipment. Keep batteries separate and do not include damaged, leaking, or swollen devices; contact local hazardous-waste services for those.", ["Keyboards", "Cables", "Chargers", "Small electronic devices"], 40, "electronics"],
  ["Textile Waste", "textile-waste", "Collection of reusable and recyclable textile materials.", ["Old clothes", "Fabric scraps", "Curtains"], 10, "textile"],
  ["Rubber Waste", "rubber-waste", "Collection of recyclable rubber materials.", ["Rubber products", "Tubes", "Rubber scraps"], 12, "rubber"],
  ["Wood Waste", "wood-waste", "Collection of reusable and recyclable wood materials.", ["Wooden furniture scraps", "Untreated wood", "Wooden packaging"], 7, "wood"],
  ["Construction Waste", "construction-waste", "Collection of suitable construction and renovation waste. Asbestos, chemicals, and other hazardous building materials are not accepted as ordinary recyclable waste.", ["Bricks", "Concrete fragments", "Tiles"], 4, "construction"],
  ["Used Cooking Oil", "used-cooking-oil", "Collection of used cooking oil for appropriate recycling and processing. Cool and seal oil in a leak-proof container before pickup.", ["Used vegetable oil", "Restaurant cooking oil"], 20, "oil"],
  ["Battery Waste", "battery-waste", "Collection of used batteries for specialized recycling and safe handling. Tape terminals and keep batteries dry; do not include leaking, swollen, or damaged batteries. Contact local hazardous-waste services for damaged batteries.", ["Household batteries", "Rechargeable batteries"], 50, "battery"],
] as const;

async function seedCategories() {
  let inserted = 0;
  let skipped = 0;
  try {
    await connectDatabase();
    for (const [name, slug, description, acceptedWasteExamples, unitPrice, image] of categories) {
      const existing = await Category.findOne({
        $or: [{ slug }, { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }],
      }).select("_id").lean();
      if (existing) {
        skipped += 1;
        continue;
      }
      await Category.create({
        name,
        slug,
        description,
        acceptedWasteExamples: [...acceptedWasteExamples],
        unit: "KG",
        unitPrice,
        imageUrl: `/category-images/${image}.svg`,
        isActive: true,
        sortOrder: inserted + skipped,
      });
      inserted += 1;
    }
    console.info(`Category seed complete: ${inserted} inserted, ${skipped} skipped.`);
  } finally {
    await mongoose.disconnect();
  }
}

void seedCategories().catch((error: unknown) => {
  console.error("Category seed failed:", error instanceof Error ? error.message : "Unknown database error.");
  process.exitCode = 1;
});
