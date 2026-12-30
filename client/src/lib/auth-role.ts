export type AuthRole = "ADMIN" | "OPERATOR" | "CUSTOMER";
export type AuthEntry = "login" | "register";

export function parseAuthRole(value: string | null | undefined): AuthRole | null {
  if (value === "ADMIN" || value === "OPERATOR" || value === "CUSTOMER") {
    return value;
  }
  return null;
}

export function getRoleDashboardPath(role: AuthRole): string {
  if (role === "ADMIN") return "/admin/dashboard";
  if (role === "OPERATOR") return "/operator/dashboard";
  return "/dashboard";
}

export function buildRoleAuthRoute(entry: AuthEntry, role: AuthRole): string {
  if (entry === "login") {
    return `/login?role=${role}`;
  }
  if (role === "CUSTOMER") {
    return `/register?role=CUSTOMER`;
  }
  return `/login?role=${role}&notice=registration-disabled`;
}

export function getRoleMismatchMessage(
  actualRole: AuthRole,
  selectedRole: AuthRole,
): string | null {
  if (actualRole === selectedRole) return null;
  return `This account is ${actualRole.toLowerCase()}, not ${selectedRole.toLowerCase()}. Sign out and use the correct account for this role.`;
}
