import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase() {
  await mongoose.connect(env.mongoUri, {
    appName: "ecocollect-api",
    serverSelectionTimeoutMS: 10000,
  });

  const database = mongoose.connection.db;

  if (!database) {
    throw new Error("Mongoose connected without an active database.");
  }

  return database;
}
