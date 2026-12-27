import { z } from "zod";
import { listQuerySchema } from "../../utils/list-query.js";

const areaFields = {
  name: z.string().trim().min(2).max(100),
  nameBn: z.string().trim().min(1).max(120).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(500).optional(),
  city: z.string().trim().min(2).max(100),
  district: z.string().trim().min(2).max(100),
  districtBn: z.string().trim().min(1).max(120).optional(),
  division: z.string().trim().min(2).max(100).optional(),
  divisionCode: z.string().trim().min(2).max(20).optional(),
  districtCode: z.string().trim().min(2).max(20).optional(),
  upazila: z.string().trim().min(2).max(120).optional(),
  upazilaCode: z.string().trim().min(2).max(30).optional(),
  upazilaNameBn: z.string().trim().min(1).max(120).optional(),
  postalCodes: z.array(z.string().regex(/^\d{3,10}$/)).max(100),
  isActive: z.boolean(),
};

export const createAreaSchema = z
  .object({
    ...areaFields,
    postalCodes: areaFields.postalCodes.default([]),
    isActive: areaFields.isActive.default(true),
  })
  .strict();

export const updateAreaSchema = z
  .object(areaFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field.");

export const areaListSchema = listQuerySchema
  .extend({
    city: z.string().trim().min(1).max(100).optional(),
    district: z.string().trim().min(1).max(100).optional(),
    isActive: z.enum(["true", "false"]).optional(),
    divisionCode: z.string().trim().min(2).max(20).optional(),
    districtCode: z.string().trim().min(2).max(20).optional(),
  })
  .strict();

export const publicAreaListSchema = listQuerySchema
  .extend({
    city: z.string().trim().min(1).max(100).optional(),
    district: z.string().trim().min(1).max(100).optional(),
    divisionCode: z.string().trim().min(2).max(20).optional(),
    districtCode: z.string().trim().min(2).max(20).optional(),
  })
  .strict();

export const areaIdSchema = z
  .object({ id: z.string().regex(/^[\da-f]{24}$/i) })
  .strict();

export type AreaListInput = z.infer<typeof areaListSchema>;
