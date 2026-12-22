import { z } from "zod";
import { userRoleSchema } from "./user-role.js";
import { listQuerySchema } from "../../utils/list-query.js";

export const userListSchema = listQuerySchema
  .extend({
    role: userRoleSchema.optional(),
    isActive: z.enum(["true", "false"]).optional(),
  })
  .strict();

export const userIdSchema = z
  .object({ id: z.string().min(1).max(128) })
  .strict();

export const updateOperatorSchema = z
  .object({ name: z.string().trim().min(2).max(100) })
  .strict();

export const updateOperatorStatusSchema = z
  .object({ isActive: z.boolean() })
  .strict();

export const updateCustomerProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.union([z.string().trim().min(7).max(30), z.literal("")]).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one profile field.");

export type UserListInput = z.infer<typeof userListSchema>;
