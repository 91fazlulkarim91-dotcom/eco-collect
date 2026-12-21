import type { UserModel } from "./user.model.js";

export function getCurrentUser(user: UserModel): UserModel {
  return {
    id: user.id,
    role: user.role,
  };
}
