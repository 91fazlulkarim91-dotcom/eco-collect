import "dotenv/config";
import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import { APIError } from "better-auth/api";
import { z } from "zod";
import { connectDatabase } from "../config/database.js";
import { createAuth } from "../modules/auth/auth.js";
import { provisionUser } from "../modules/users/users.service.js";
import type { UserRole } from "../modules/users/user-role.js";

const accountSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z
    .string()
    .trim()
    .pipe(z.email())
    .transform((email) => email.toLowerCase())
    .refine(
      (email) => email.endsWith("@gmail.com"),
      "Demo account email must be a valid Gmail address.",
    ),
  password: z.string().min(12).max(128),
  phone: z.string().trim().min(7).max(30),
});

const DEMO_SEED_PHONE = "DEMO-SEED-0001";

const demoInputSchema = z.object({
  DEMO_ENV_ENABLED: z.literal("true"),
  DEMO_ENVIRONMENT: z.literal("demo"),
  DEMO_ADMIN_EMAIL: accountSchema.shape.email,
  DEMO_ADMIN_PASSWORD: accountSchema.shape.password,
  DEMO_OPERATOR_EMAIL: accountSchema.shape.email,
  DEMO_OPERATOR_PASSWORD: accountSchema.shape.password,
  DEMO_CUSTOMER_EMAIL: accountSchema.shape.email,
  DEMO_CUSTOMER_PASSWORD: accountSchema.shape.password,
});

export type DemoAccountInput = z.infer<typeof accountSchema>;
export type DemoSeedInput = z.infer<typeof demoInputSchema>;
export type DemoAccountAction = "create" | "repair" | "conflict";

export function parseDemoInput(environment: NodeJS.ProcessEnv): DemoSeedInput {
  const result = demoInputSchema.safeParse(environment);
  if (!result.success) {
    const fields = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join(", ");
    throw new Error(
      `Demo account configuration is invalid or disabled. Set DEMO_ENV_ENABLED=true and DEMO_ENVIRONMENT=demo, then configure all DEMO_* credentials. Invalid/missing fields: ${fields}`,
    );
  }
  return result.data;
}

export function decideDemoAccountAction(
  existing: { demoAccount?: unknown } | null,
): DemoAccountAction {
  if (!existing) return "create";
  if (existing.demoAccount === true) return "repair";
  return "conflict";
}

export function demoAccounts(input: DemoSeedInput): Array<{
  role: UserRole;
  account: DemoAccountInput;
}> {
  return [
    {
      role: "ADMIN",
      account: {
        name: "Admin Demo",
        email: input.DEMO_ADMIN_EMAIL,
        password: input.DEMO_ADMIN_PASSWORD,
        phone: DEMO_SEED_PHONE,
      },
    },
    {
      role: "OPERATOR",
      account: {
        name: "Operator Demo",
        email: input.DEMO_OPERATOR_EMAIL,
        password: input.DEMO_OPERATOR_PASSWORD,
        phone: DEMO_SEED_PHONE,
      },
    },
    {
      role: "CUSTOMER",
      account: {
        name: "Customer Demo",
        email: input.DEMO_CUSTOMER_EMAIL,
        password: input.DEMO_CUSTOMER_PASSWORD,
        phone: DEMO_SEED_PHONE,
      },
    },
  ];
}

async function createDemoAccount(
  auth: Awaited<ReturnType<typeof createAuth>>,
  role: UserRole,
  account: DemoAccountInput,
) {
  const internalAdapter = (await auth.$context).internalAdapter;
  if (role === "CUSTOMER") {
    let createdUser: Awaited<ReturnType<typeof auth.api.signUpEmail>>["user"];
    try {
      ({ user: createdUser } = await auth.api.signUpEmail({ body: account }));
    } catch (error) {
      if (error instanceof APIError && error.statusCode === 422) {
        throw new Error("Demo CUSTOMER email already exists.", {
          cause: error,
        });
      }
      throw error;
    }
    await internalAdapter.updateUser(createdUser.id, {
      role: "CUSTOMER",
      isActive: true,
      demoAccount: true,
    });
    await internalAdapter.deleteUserSessions(createdUser.id);
    return createdUser.id;
  }

  const created = await provisionUser(auth, account, role);
  await internalAdapter.updateUser(created.id, {
    isActive: true,
    demoAccount: true,
  });
  return created.id;
}

async function repairDemoAccount(
  auth: Awaited<ReturnType<typeof createAuth>>,
  userId: string,
  role: UserRole,
  password: string,
) {
  const context = await auth.$context;
  const internalAdapter = context.internalAdapter;
  const passwordHash = await context.password.hash(password);
  await internalAdapter.updatePassword(userId, passwordHash);
  await internalAdapter.updateUser(userId, {
    role,
    isActive: true,
    demoAccount: true,
  });
  await internalAdapter.deleteUserSessions(userId);
}

export async function seedDemoAccounts(): Promise<void> {
  const input = parseDemoInput(process.env);
  const database = await connectDatabase();
  const auth = createAuth(database, database.client);
  const internalAdapter = (await auth.$context).internalAdapter;

  for (const { role, account } of demoAccounts(input)) {
    const existingRecord = await internalAdapter.findUserByEmail(account.email);
    const existing = existingRecord?.user as
      | ({ id: string; demoAccount?: unknown })
      | undefined;
    const action = decideDemoAccountAction(
      existing ? { demoAccount: existing.demoAccount } : null,
    );

    if (action === "conflict") {
      throw new Error(
        `Demo ${role} email already belongs to an existing unmarked account. Change DEMO_${role}_EMAIL; do not overwrite existing users.`,
      );
    }

    if (action === "create") {
      await createDemoAccount(auth, role, account);
      console.info(`Demo ${role} account created.`);
      continue;
    }

    await repairDemoAccount(auth, existing!.id, role, account.password);
    console.info(`Demo ${role} account repaired.`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void seedDemoAccounts()
    .then(() => mongoose.disconnect())
    .catch(async (error: unknown) => {
      const errorCode =
        typeof error === "object" && error !== null && "code" in error
          ? String(error.code)
          : undefined;
      console.error("Demo account setup failed:", {
        name: error instanceof Error ? error.name : "UnknownError",
        ...(errorCode ? { code: errorCode } : {}),
      });
      await mongoose.disconnect();
      process.exitCode = 1;
    });
}
