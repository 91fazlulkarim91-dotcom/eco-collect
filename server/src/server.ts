import mongoose from "mongoose";
import { createApp } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { createAuth } from "./modules/auth/auth.js";

async function startServer(): Promise<void> {
  const database = await connectDatabase();
  const auth = createAuth(database, mongoose.connection.getClient());
  const app = createApp(auth, database);
  const server = app.listen(env.port, () => {
    console.info(`EcoCollect API listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.info(`${signal} received; closing the API.`);

    try {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      await mongoose.disconnect();
    } catch (error) {
      console.error("Failed to shut down cleanly:", error);
      process.exitCode = 1;
    }
  };

  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
}

void startServer().catch(async (error: unknown) => {
  console.error("EcoCollect API failed to start:", error);
  await mongoose.disconnect();
  process.exitCode = 1;
});
