import { z } from "zod";

const wasteCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string(),
  imageUrl: z.string().optional(),
  acceptedWasteExamples: z.array(z.string()).optional(),
  unitPrice: z.number().optional(),
  unit: z.enum(["KG", "BAG", "PIECE"]).optional(),
  icon: z.string().optional(),
  isActive: z.boolean(),
});

const categoriesResponseSchema = z.object({
  data: z.array(wasteCategorySchema),
});

export type WasteCategory = z.infer<typeof wasteCategorySchema>;

export async function fetchActiveCategories(
  signal?: AbortSignal,
): Promise<WasteCategory[]> {
  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ??
    "http://localhost:4000/api";
  const response = await fetch(`${apiUrl}/v1/categories`, {
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(`Categories request failed with status ${response.status}.`);
  }

  const payload = categoriesResponseSchema.parse(await response.json());

  return payload.data.filter((category) => category.isActive);
}
