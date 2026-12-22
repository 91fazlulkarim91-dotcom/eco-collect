import { z } from "zod";
import { listQuerySchema } from "../../utils/list-query.js";

const objectId = z.string().regex(/^[\da-f]{24}$/i);

export const recyclingListSchema = listQuerySchema
  .extend({
    requestId: objectId.optional(),
    from: z.iso.datetime().optional(),
    to: z.iso.datetime().optional(),
  })
  .strict()
  .refine(
    (value) => !value.from || !value.to || new Date(value.from) <= new Date(value.to),
    { path: ["to"], message: "The 'to' date must be on or after the 'from' date." },
  );

export const createRecyclingSchema = z
  .object({
    requestId: objectId,
    material: z.string().trim().min(2).max(80),
    recycledQuantityKg: z.number().finite().positive().max(100_000),
    co2SavedKg: z.number().finite().min(0).max(1_000_000),
    notes: z.string().trim().max(1000).optional(),
  })
  .strict();

export const recyclingIdSchema = z
  .object({ id: objectId })
  .strict();

export type RecyclingListInput = z.infer<typeof recyclingListSchema>;
