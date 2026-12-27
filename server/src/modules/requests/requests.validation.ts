import { z } from "zod";
import { listQuerySchema } from "../../utils/list-query.js";
import { requestStatuses } from "./request.model.js";

const objectId = z.string().regex(/^[\da-f]{24}$/i);
const cloudinaryImageUrl = z
  .url()
  .max(2048)
  .refine((value) => {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.endsWith(".cloudinary.com") &&
      url.hostname.startsWith("res.")
    );
  }, "Image must be hosted by Cloudinary.");

const requestItemSchema = z
  .object({
    categoryId: objectId,
    quantityKg: z.number().finite().positive().max(100_000),
    description: z.string().trim().max(500).optional(),
    imageUrl: cloudinaryImageUrl.optional(),
  })
  .strict();

export const createRequestSchema = z
  .object({
    categoryId: objectId.optional(),
    areaId: objectId,
    submissionKey: z.uuid().optional(),
    divisionCode: z.string().trim().min(1).max(16).optional(),
    districtCode: z.string().trim().min(1).max(16).optional(),
    upazilaCode: z.string().trim().min(1).max(16).optional(),
    quantity: z.number().finite().positive().max(100_000).optional(),
    items: z.array(requestItemSchema).min(1).max(10).optional(),
    address: z.string().trim().min(5).max(500),
    notes: z.string().trim().max(1000).optional(),
    requestedPickupAt: z
      .iso
      .datetime()
      .refine((value) => new Date(value).getTime() > Date.now(), {
        message: "Pickup time must be in the future.",
      }),
    timeSlot: z.enum(["09:00-12:00", "12:00-15:00", "15:00-18:00"]).optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (Boolean(value.divisionCode) !== Boolean(value.districtCode)) {
      context.addIssue({
        code: "custom",
        path: [value.divisionCode ? "districtCode" : "divisionCode"],
        message: "Provide both division and district codes when validating a location path.",
      });
    }
    if (value.items) {
      if (!value.timeSlot) {
        context.addIssue({
          code: "custom",
          path: ["timeSlot"],
          message: "Choose a pickup time slot.",
        });
      }
      const categoryIds = value.items.map((item) => item.categoryId);
      if (new Set(categoryIds).size !== categoryIds.length) {
        context.addIssue({
          code: "custom",
          path: ["items"],
          message: "Each waste category can only be included once.",
        });
      }
    } else if (!value.categoryId || value.quantity === undefined) {
      context.addIssue({
        code: "custom",
        message: "Provide at least one category and quantity.",
      });
    }
  });

export const requestListSchema = listQuerySchema
  .extend({
    status: z.enum(requestStatuses).optional(),
    areaId: objectId.optional(),
    categoryId: objectId.optional(),
    customerId: z.string().min(1).max(128).optional(),
    paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED", "CANCELLED"]).optional(),
    from: z.iso.datetime().optional(),
    to: z.iso.datetime().optional(),
  })
  .strict()
  .refine(
    (value) => !value.from || !value.to || new Date(value.from) <= new Date(value.to),
    { path: ["to"], message: "The 'to' date must be on or after the 'from' date." },
  );

export const requestIdSchema = z
  .object({ id: objectId })
  .strict();

export const requestStatusSchema = z
  .object({
    status: z.enum(requestStatuses),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const actualWeightsSchema = z
  .object({
    items: z.array(
      z.object({
        categoryId: objectId,
        quantityKg: z.number().finite().min(0).max(100_000),
      }).strict(),
    ).min(1).max(10),
  })
  .strict()
  .superRefine(({ items }, context) => {
    const ids = items.map((item) => item.categoryId);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: "custom",
        path: ["items"],
        message: "Each waste category can only be recorded once.",
      });
    }
  });

export const assignRequestSchema = z
  .object({ operatorId: z.string().min(1).max(128) })
  .strict();

export const rejectRequestSchema = z
  .object({ reason: z.string().trim().min(5).max(500) })
  .strict();

export type RequestListInput = z.infer<typeof requestListSchema>;
