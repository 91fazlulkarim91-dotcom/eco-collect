import type { RequestHandler } from "express";
import { createOperatorSchema } from "./operator.validation.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import { provisionUser } from "./users.service.js";

export function createOperatorController(
  auth: BetterAuthInstance,
): RequestHandler {
  return async (_request, response, next) => {
    try {
      const input = createOperatorSchema.parse(response.locals.validatedInput);
      const operator = await provisionUser(auth, input, "OPERATOR");

      response.status(201).json({ data: operator });
    } catch (error) {
      next(error);
    }
  };
}
