import type { UserRole } from "./user-role.js";

export interface UserModel {
  id: string;
  role: UserRole;
}
