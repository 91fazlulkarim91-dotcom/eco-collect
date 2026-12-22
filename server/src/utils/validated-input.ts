import type { Response } from "express";

export function getValidatedInput<T>(response: Response): T {
  return response.locals.validatedInput as T;
}
