import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import type { Db, MongoClient } from "mongodb";
import { env } from "../../config/env.js";
import { isUserRole, userRoleSchema } from "../users/user-role.js";

export function createAuth(database: Db, client: MongoClient) {
  return betterAuth({
    database: mongodbAdapter(database, { client }),
    baseURL: env.betterAuthUrl,
    secret: env.betterAuthSecret,
    trustedOrigins: [env.clientOrigin],
    emailAndPassword: {
      enabled: true,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: true,
          defaultValue: "CUSTOMER",
          input: false,
          validator: {
            output: userRoleSchema,
          },
        },
      },
    },
    plugins: [
      jwt({
        jwt: {
          issuer: env.betterAuthUrl,
          audience: env.jwtAudience,
          expirationTime: "15 minutes",
          definePayload: ({ user }) => {
            if (!isUserRole(user.role)) {
              throw new Error("The authenticated user has an invalid role.");
            }

            return { role: user.role };
          },
        },
      }),
    ],
  });
}

export type BetterAuthInstance = ReturnType<typeof createAuth>;
