import type { Request } from "express";
import { AppError } from "./app-error.js";

export function getRouteParam(request: Request, name: string): string {
  const value = request.params[name];
  if (typeof value !== "string") {
    throw new AppError(400, "INVALID_ROUTE_PARAMETER", "A route parameter is invalid.");
  }
  return value;
}
