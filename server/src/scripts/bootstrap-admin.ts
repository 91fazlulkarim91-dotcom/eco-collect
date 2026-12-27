import "dotenv/config";
import { randomUUID } from "node:crypto";
import { MongoServerError } from "mongodb";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDatabase } from "../config/database.js";
import { createAuth } from "../modules/auth/auth.js";
import { provisionUser } from "../modules/users/users.service.js";

const bootstrapInputSchema = z.object({
  INITIAL_ADMIN_NAME: z.string().trim().min(2).max(100),
  INITIAL_ADMIN_EMAIL: z
    .string()
    .trim()
    .pipe(z.email())
    .transform((email) => email.toLowerCase()),
  INITIAL_ADMIN_PASSWORD: z.string().min(12).max(128),
  INITIAL_ADMIN_PHONE: z.string().trim().min(7).max(30),
});

type BootstrapLock = {
  _id: string;
  runId: string;
  createdAt: Date;
};

async function bootstrapAdmin(): Promise<void> {
  const parsedInput = bootstrapInputSchema.safeParse(process.env);

  if (!parsedInput.success) {
    const fields = parsedInput.error.issues
      .map((issue) => issue.path.join("."))
      .join(", ");
    throw new Error(`Invalid initial admin configuration: ${fields}`);
  }

  const database = await connectDatabase();
  const auth = createAuth(database, mongoose.connection.getClient());
  const lockId = "initial-admin";
  const runId = randomUUID();
  const locks = database.collection<BootstrapLock>("ecocollect_setup_locks");
  let lockClaimed = false;
  let completed = false;

  try {
    try {
      await locks.insertOne({
        _id: lockId,
        runId,
        createdAt: new Date(),
      });
      lockClaimed = true;
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        throw new Error(
          "Initial admin setup was already claimed. Check for an existing ADMIN account before retrying.",
          { cause: error },
        );
      }

      throw error;
    }

    const internalAdapter = (await auth.$context).internalAdapter;
    const adminCount = await internalAdapter.countTotalUsers([
      { field: "role", value: "ADMIN" },
    ]);

    if (adminCount > 0) {
      throw new Error(
        "An ADMIN account already exists; initial setup is only allowed once.",
      );
    }

    const admin = await provisionUser(
      auth,
      {
        name: parsedInput.data.INITIAL_ADMIN_NAME,
        email: parsedInput.data.INITIAL_ADMIN_EMAIL,
        password: parsedInput.data.INITIAL_ADMIN_PASSWORD,
        phone: parsedInput.data.INITIAL_ADMIN_PHONE,
      },
      "ADMIN",
    );

    completed = true;
    console.info(`Initial ADMIN account created for ${admin.email}.`);
    console.info(
      "Remove the INITIAL_ADMIN_* values from the environment.",
    );
  } catch (error) {
    if (lockClaimed && !completed) {
      try {
        await locks.deleteOne({ _id: lockId, runId });
      } catch (cleanupError) {
        console.error("Failed to release the initial admin setup lock:", cleanupError);
      }
    }

    throw error;
  } finally {
    await mongoose.disconnect();
  }
}

void bootstrapAdmin().catch((error: unknown) => {
  console.error("Initial admin setup failed:", error);
  process.exitCode = 1;
});
