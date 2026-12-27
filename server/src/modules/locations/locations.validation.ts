import { z } from "zod";

const locationQuery = z
  .object({
    division: z.string().trim().min(1).max(120).optional(),
    district: z.string().trim().min(1).max(120).optional(),
    q: z.string().trim().min(1).max(120).optional(),
  })
  .strict();

export const districtsQuerySchema = z
  .object({ division: z.string().trim().min(1).max(120) })
  .strict();

export const upazilasQuerySchema = locationQuery;

export type UpazilasQuery = z.infer<typeof upazilasQuerySchema>;
