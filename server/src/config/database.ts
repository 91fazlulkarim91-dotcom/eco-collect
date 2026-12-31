import mongoose from "mongoose";
import type { Db } from "mongodb";
import { env } from "./env.js";

let connectionPromise: Promise<Db> | undefined;

export function assertExpectedDatabaseName(
  databaseName: string,
  expectedDatabaseName = "ecocollect_user",
): void {
  if (databaseName !== expectedDatabaseName) {
    throw new Error(
      `MongoDB database mismatch: expected "${expectedDatabaseName}", received "${databaseName}". Refusing to start.`,
    );
  }
}

export function connectDatabase(): Promise<Db> {
  const currentDatabase = mongoose.connection.db;
  if (mongoose.connection.readyState === 1 && currentDatabase) {
    return Promise.resolve(currentDatabase);
  }
  if (connectionPromise) return connectionPromise;

  const pending = mongoose
    .connect(env.mongoUri, {
      appName: "ecocollect-api",
      serverSelectionTimeoutMS: 10000,
      dbName: env.mongoDbName,
    })
    .then(() => {
      const database = mongoose.connection.db;
      if (!database) {
        throw new Error("Mongoose connected without an active database.");
      }
      assertExpectedDatabaseName(database.databaseName);
      return database;
    });

  connectionPromise = pending;
  void pending.then(
    () => {
      if (connectionPromise === pending) connectionPromise = undefined;
    },
    () => {
      if (connectionPromise === pending) connectionPromise = undefined;
    },
  );

  return pending;
}
