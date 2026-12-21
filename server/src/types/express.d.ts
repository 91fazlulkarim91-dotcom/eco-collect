import type { UserModel } from "../modules/users/user.model.js";

declare global {
  namespace Express {
    interface Request {
      authUser?: UserModel;
    }

    interface Locals {
      validatedInput?: unknown;
    }
  }
}

export {};
