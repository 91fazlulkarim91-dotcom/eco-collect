import "dotenv/config";
import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CLIENT_ORIGIN: z
    .string()
    .url()
    .refine((value) => new URL(value).origin === value, "must be an origin without a path"),
  MONGODB_URI: z
    .string()
    .min(1)
    .refine(
      (value) => value.startsWith("mongodb://") || value.startsWith("mongodb+srv://"),
      "must be a mongodb:// or mongodb+srv:// URI",
    ),
  BETTER_AUTH_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  JWT_AUDIENCE: z.string().min(1).default("ecocollect-api"),
});

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  const issues = result.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${issues}`);
}

export const env = {
  nodeEnv: result.data.NODE_ENV,
  port: result.data.PORT,
  clientOrigin: result.data.CLIENT_ORIGIN,
  mongoUri: result.data.MONGODB_URI,
  betterAuthUrl: result.data.BETTER_AUTH_URL,
  betterAuthSecret: result.data.BETTER_AUTH_SECRET,
  jwtAudience: result.data.JWT_AUDIENCE,
};
