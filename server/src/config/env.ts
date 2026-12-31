import "dotenv/config";
import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CLIENT_ORIGIN: z
    .string()
    .url()
    .refine((value) => {
      const url = new URL(value);
      return (
        (url.protocol === "http:" || url.protocol === "https:") &&
        url.origin === value &&
        url.username === "" &&
        url.password === ""
      );
    }, "must be a valid HTTP/HTTPS origin without a path, query, hash, credentials, or trailing slash"),
  MONGODB_URI: z
    .string()
    .min(1)
    .refine(
      (value) => value.startsWith("mongodb://") || value.startsWith("mongodb+srv://"),
      "must be a mongodb:// or mongodb+srv:// URI",
    ),
  MONGODB_DB_NAME: z
    .literal("ecocollect_user")
    .default("ecocollect_user"),
  BETTER_AUTH_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  GOOGLE_CLIENT_ID: z.string().trim().optional().transform((value) => value || undefined),
  GOOGLE_CLIENT_SECRET: z.string().trim().optional().transform((value) => value || undefined),
  JWT_AUDIENCE: z.string().min(1).default("ecocollect-api"),
  GEMINI_API_KEY: z
    .string()
    .trim()
    .transform((value) => (value === "" ? undefined : value))
    .optional(),
  GEMINI_MODEL: z
    .string()
    .regex(/^[A-Za-z0-9._-]+$/)
    .default("gemini-3.8-flash"),
  CLOUDINARY_CLOUD_NAME: z.string().trim().optional().transform((value) => value || undefined),
  CLOUDINARY_API_KEY: z.string().trim().optional().transform((value) => value || undefined),
  CLOUDINARY_API_SECRET: z.string().trim().optional().transform((value) => value || undefined),
  STRIPE_SECRET_KEY: z
    .string()
    .trim()
    .transform((value) => (value === "" ? undefined : value))
    .refine(
      (value) => !value || (!value.startsWith("pk_") && /^(sk|rk)_(test|live)_/.test(value)),
      "must be a valid Stripe secret key (sk_test_*, sk_live_*, or rk_*), never a publishable key",
    )
    .optional(),
  STRIPE_WEBHOOK_SECRET: z
    .string()
    .trim()
    .transform((value) => (value === "" ? undefined : value))
    .refine(
      (value) => !value || value.startsWith("whsec_"),
      "must start with whsec_",
    )
    .optional(),
  STRIPE_PRICE_ID_MONTHLY: z
    .string()
    .trim()
    .transform((value) => (value === "" ? undefined : value))
    .refine(
      (value) => !value || value.startsWith("price_"),
      "must start with price_",
    )
    .optional(),
  STRIPE_PRICE_ID_YEARLY: z
    .string()
    .trim()
    .transform((value) => (value === "" ? undefined : value))
    .refine(
      (value) => !value || value.startsWith("price_"),
      "must start with price_",
    )
    .optional(),
}).superRefine((value, context) => {
  const cloudinaryValues = [
    value.CLOUDINARY_CLOUD_NAME,
    value.CLOUDINARY_API_KEY,
    value.CLOUDINARY_API_SECRET,
  ];
  if (cloudinaryValues.some(Boolean) && !cloudinaryValues.every(Boolean)) {
    context.addIssue({
      code: "custom",
      path: ["CLOUDINARY_CLOUD_NAME"],
      message: "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET must be configured together.",
    });
  }
  if (
    value.CLOUDINARY_CLOUD_NAME &&
    !/^[a-zA-Z0-9_-]+$/.test(value.CLOUDINARY_CLOUD_NAME)
  ) {
    context.addIssue({
      code: "custom",
      path: ["CLOUDINARY_CLOUD_NAME"],
      message: "must contain only letters, numbers, underscores, or hyphens",
    });
  }
  if (Boolean(value.GOOGLE_CLIENT_ID) !== Boolean(value.GOOGLE_CLIENT_SECRET)) {
    context.addIssue({
      code: "custom",
      path: ["GOOGLE_CLIENT_ID"],
      message: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured together.",
    });
  }
});

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  const issues = result.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${issues}`);
}

if (!result.data.STRIPE_SECRET_KEY) {
  console.warn(
    "Stripe configuration missing: set STRIPE_SECRET_KEY in the backend Production environment.",
  );
}
if (result.data.NODE_ENV === "production") {
  if (!result.data.STRIPE_WEBHOOK_SECRET) {
    console.warn(
      "Stripe webhook configuration missing: set STRIPE_WEBHOOK_SECRET in the backend Production environment.",
    );
  }
  if (!result.data.STRIPE_PRICE_ID_MONTHLY) {
    console.warn(
      "Stripe monthly price configuration missing: set STRIPE_PRICE_ID_MONTHLY in the backend Production environment.",
    );
  }
  if (!result.data.STRIPE_PRICE_ID_YEARLY) {
    console.warn(
      "Stripe yearly price configuration missing: set STRIPE_PRICE_ID_YEARLY in the backend Production environment.",
    );
  }
}

export const env = {
  nodeEnv: result.data.NODE_ENV,
  port: result.data.PORT,
  clientOrigin: result.data.CLIENT_ORIGIN,
  mongoUri: result.data.MONGODB_URI,
  mongoDbName: result.data.MONGODB_DB_NAME,
  betterAuthUrl: result.data.BETTER_AUTH_URL,
  betterAuthSecret: result.data.BETTER_AUTH_SECRET,
  googleClientId: result.data.GOOGLE_CLIENT_ID,
  googleClientSecret: result.data.GOOGLE_CLIENT_SECRET,
  jwtAudience: result.data.JWT_AUDIENCE,
  geminiApiKey: result.data.GEMINI_API_KEY,
  geminiModel: result.data.GEMINI_MODEL,
  cloudinaryCloudName: result.data.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: result.data.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: result.data.CLOUDINARY_API_SECRET,
  stripeSecretKey: result.data.STRIPE_SECRET_KEY,
  stripeWebhookSecret: result.data.STRIPE_WEBHOOK_SECRET,
  stripePriceIdMonthly: result.data.STRIPE_PRICE_ID_MONTHLY,
  stripePriceIdYearly: result.data.STRIPE_PRICE_ID_YEARLY,
};
