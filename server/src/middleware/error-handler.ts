import type { ErrorRequestHandler } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

function getBodyParserError(error: unknown): AppError | undefined {
  if (!(error instanceof Error) || !("type" in error)) {
    return undefined;
  }

  if (error.type === "entity.parse.failed") {
    return new AppError(400, "INVALID_JSON", "The request body is not valid JSON.");
  }

  if (error.type === "entity.too.large") {
    return new AppError(413, "PAYLOAD_TOO_LARGE", "The request body exceeds the allowed size.");
  }

  return undefined;
}

function getMongoError(error: unknown): AppError | undefined {
  if (error instanceof mongoose.Error.ValidationError) {
    return new AppError(400, "MODEL_VALIDATION_ERROR", "The stored data failed validation.");
  }
  if (error instanceof mongoose.Error.CastError) {
    return new AppError(400, "INVALID_IDENTIFIER", "A supplied identifier is invalid.");
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    return new AppError(
      409,
      "DUPLICATE_RESOURCE",
      "A record with the supplied unique value already exists.",
    );
  }
  return undefined;
}

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const bodyParserError = getBodyParserError(error);
  const mongoError = getMongoError(error);
  let appError: AppError;

  if (error instanceof AppError) {
    appError = error;
  } else if (error instanceof ZodError) {
    appError = new AppError(
      400,
      "VALIDATION_ERROR",
      "The request contains invalid data.",
      error.issues.map((issue) => ({
        code: issue.code,
        path: issue.path,
        message: issue.message,
      })),
    );
  } else if (bodyParserError) {
    appError = bodyParserError;
  } else if (mongoError) {
    appError = mongoError;
  } else {
    console.error("Unhandled API error:", error);
    appError = new AppError(500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred.");
  }

  const safeProductionMessages = new Set([
    "STRIPE_NOT_CONFIGURED",
    "DATABASE_UNAVAILABLE",
    "SERVICE_UNAVAILABLE",
  ]);
  const message =
    appError.statusCode >= 500 &&
    env.nodeEnv === "production" &&
    !safeProductionMessages.has(appError.code)
      ? "An unexpected error occurred."
      : appError.message;

  response.status(appError.statusCode).json({
    error: {
      code: appError.code,
      message,
      ...(appError.details === undefined ? {} : { details: appError.details }),
    },
  });
};
