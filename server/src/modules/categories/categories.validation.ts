import { z } from "zod";
import { listQuerySchema } from "../../utils/list-query.js";

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const categoryFields = {
  name: z.string().trim().min(2).max(80),
  slug: slugSchema,
  description: z.string().trim().min(2).max(500),
  unit: z.enum(["KG", "BAG", "PIECE"]),
  unitPrice: z.number().finite().positive().max(1_000_000),
  imageUrl: z.union([
    z.url().max(2048).refine((value) => ["http:", "https:"].includes(new URL(value).protocol)),
    z.string().regex(/^\/category-images\/[a-z0-9-]+\.svg$/).max(2048),
  ]).optional(),
  acceptedWasteExamples: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
  icon: z.string().trim().min(1).max(40).optional(),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(100_000),
};

export const createCategorySchema = z
  .object({
    ...categoryFields,
    isActive: categoryFields.isActive.default(true),
    sortOrder: categoryFields.sortOrder.default(0),
  })
  .strict();

export const updateCategorySchema = z
  .object(categoryFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field.");

export const categoryListSchema = listQuerySchema
  .extend({ isActive: z.enum(["true", "false"]).optional() })
  .strict();

export const publicCategoryListSchema = listQuerySchema;

export const categoryIdSchema = z
  .object({ id: z.string().regex(/^[\da-f]{24}$/i) })
  .strict();

export type CategoryListInput = z.infer<typeof categoryListSchema>;
