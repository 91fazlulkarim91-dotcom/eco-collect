import mongoose from "mongoose";
import type { RequestHandler } from "express";
import { AppError } from "../../utils/app-error.js";

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 8;
const COLLECTION_NAME = "ai_chat_rate_limits";

let indexesReady: Promise<void> | undefined;

async function allowChatRequest(userId: string): Promise<boolean> {
  const database = mongoose.connection.db;
  if (!database) {
    throw new Error("MongoDB is not connected.");
  }

  const collection = database.collection<{
    userId: string;
    window: number;
    count: number;
    expiresAt: Date;
  }>(COLLECTION_NAME);

  indexesReady ??= Promise.all([
    collection.createIndex(
      { userId: 1, window: 1 },
      { unique: true, name: "user_window_unique" },
    ),
    collection.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: "expiry_ttl" },
    ),
  ]).then(() => undefined).catch((error: unknown) => {
    indexesReady = undefined;
    throw error;
  });
  await indexesReady;

  const now = Date.now();
  const window = Math.floor(now / WINDOW_MS);
  const record = await collection.findOneAndUpdate(
    { userId, window },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date((window + 2) * WINDOW_MS) },
    },
    { upsert: true, returnDocument: "after", includeResultMetadata: false },
  );

  return (record?.count ?? MAX_REQUESTS_PER_WINDOW + 1) <= MAX_REQUESTS_PER_WINDOW;
}

export const limitAiChatRequests: RequestHandler = async (request, response, next) => {
  const userId = request.authUser?.id;
  if (!userId) {
    next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));
    return;
  }

  try {
    if (!(await allowChatRequest(userId))) {
      response.setHeader("Retry-After", "60");
      next(new AppError(429, "AI_RATE_LIMITED", "Please wait a minute before asking another question."));
      return;
    }
    next();
  } catch (error) {
    console.error("Unable to apply AI chat rate limit.", {
      userId,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    next(new AppError(503, "AI_RATE_LIMIT_UNAVAILABLE", "The AI assistant is temporarily unavailable."));
  }
};
