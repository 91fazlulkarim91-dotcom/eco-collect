import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import type { Db, MongoClient } from "mongodb";
import { z } from "zod";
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
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    socialProviders:
      env.googleClientId && env.googleClientSecret
        ? {
            google: {
              clientId: env.googleClientId,
              clientSecret: env.googleClientSecret,
            },
          }
        : {},
    advanced: {
      defaultCookieAttributes: {
        sameSite: env.nodeEnv === "production" ? "none" : "lax",
        secure: env.nodeEnv === "production",
      },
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
        isActive: {
          type: "boolean",
          required: false,
          defaultValue: true,
          input: false,
          validator: {
            output: z.boolean().optional(),
          },
        },
        demoAccount: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
          validator: {
            output: z.boolean().optional(),
          },
        },
        phone: {
          type: "string",
          required: false,
          validator: {
            input: z.string().trim().min(7).max(30).optional(),
            output: z.string().optional(),
          },
        },
        isPremium: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
          validator: {
            output: z.boolean().optional(),
          },
        },
        subscriptionId: {
          type: "string",
          required: false,
          input: false,
          validator: {
            output: z.string().optional(),
          },
        },
        subscriptionStatus: {
          type: "string",
          required: false,
          input: false,
          validator: {
            output: z.string().optional(),
          },
        },
        stripeCustomerId: {
          type: "string",
          required: false,
          input: false,
          validator: {
            output: z.string().optional(),
          },
        },
        premiumSince: {
          type: "date",
          required: false,
          input: false,
          validator: {
            output: z.date().optional(),
          },
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: { ...user, role: "CUSTOMER", isActive: true, isPremium: false },
          }),
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (context) => {
        if (context.path !== "/sign-up/email") return;
        const phone = z.string().trim().min(7).max(30).safeParse(context.body?.phone);
        if (!phone.success) {
          throw APIError.from("BAD_REQUEST", {
            code: "INVALID_PHONE",
            message: "A valid phone number is required.",
          });
        }
        if (context.body) context.body.phone = phone.data;
      }),
    },
    plugins: [
      jwt({
        // Use a new key encrypted with the current secret and retain old
        // EdDSA public keys so already-issued tokens remain verifiable.
        jwks: {
          keyPairConfig: { alg: "ES256" },
          keyPairConfigs: [{ alg: "EdDSA", crv: "Ed25519" }],
        },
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
