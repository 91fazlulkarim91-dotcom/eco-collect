import type { RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../utils/app-error.js";

type RequestPart = "body" | "params" | "query";

export function validateRequest(
  schema: z.ZodType,
  part: RequestPart = "body",
): RequestHandler {
  return (request, response, next) => {
    const input = request[part];
    const result = schema.safeParse(input);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        code: issue.code,
        path: issue.path,
        message: issue.message,
      }));

      next(
        new AppError(
          400,
          "VALIDATION_ERROR",
          "The request contains invalid data.",
          details,
        ),
      );
      return;
    }

    response.locals.validatedInput = result.data;
    next();
  };
}
