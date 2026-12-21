import { z } from "zod";

export const userRoles = ["ADMIN", "OPERATOR", "CUSTOMER"] as const;
export const userRoleSchema = z.enum(userRoles);

export type UserRole = z.infer<typeof userRoleSchema>;

export function isUserRole(value: unknown): value is UserRole {
  return userRoleSchema.safeParse(value).success;
}
