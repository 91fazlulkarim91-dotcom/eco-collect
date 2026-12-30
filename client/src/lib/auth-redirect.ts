import { z } from "zod";
import { apiBaseUrl, authBaseUrl } from "@/lib/auth-client";
import { getRoleDashboardPath } from "@/lib/auth-role";

export const userRoles = ["ADMIN", "OPERATOR", "CUSTOMER"] as const;
export const userRoleSchema = z.enum(userRoles);

export const roleDashboardPaths = {
  ADMIN: getRoleDashboardPath("ADMIN"),
  OPERATOR: getRoleDashboardPath("OPERATOR"),
  CUSTOMER: getRoleDashboardPath("CUSTOMER"),
} as const;

const jwtResponseSchema = z.object({
  token: z.string().min(1),
});

const currentUserResponseSchema = z.object({
  data: z.object({
    id: z.string().min(1),
    role: userRoleSchema,
  }),
});

export type UserRole = z.infer<typeof userRoleSchema>;
export type CurrentUser = z.infer<typeof currentUserResponseSchema>["data"];

let authenticatedUserRequest: Promise<CurrentUser> | undefined;

async function requestAuthenticatedUser(): Promise<CurrentUser> {
  const tokenResponse = await fetch(`${authBaseUrl}/api/auth/token`, {
    credentials: "include",
    cache: "no-store",
  });

  if (!tokenResponse.ok) {
    throw new Error("Could not obtain an authentication token.");
  }

  const { token } = jwtResponseSchema.parse(await tokenResponse.json());
  const userResponse = await fetch(`${apiBaseUrl}/v1/users/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (!userResponse.ok) {
    throw new Error("Could not verify the current user.");
  }

  return currentUserResponseSchema.parse(await userResponse.json()).data;
}

export function fetchAuthenticatedUser(): Promise<CurrentUser> {
  if (authenticatedUserRequest) return authenticatedUserRequest;

  const request = requestAuthenticatedUser();
  authenticatedUserRequest = request;
  void request.finally(() => {
    if (authenticatedUserRequest === request) authenticatedUserRequest = undefined;
  }).catch(() => undefined);

  return request;
}
