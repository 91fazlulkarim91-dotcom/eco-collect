import Stripe from "stripe";

export type StripeFactory = (secretKey: string) => Stripe;

export function createStripeClient(
  secretKey?: string,
  factory: StripeFactory = (key) =>
    new Stripe(key, {
      appInfo: { name: "EcoCollect API" },
    }),
): Stripe {
  const normalized = secretKey?.trim();
  if (!normalized) {
    throw new Error("Missing STRIPE_SECRET_KEY environment variable.");
  }
  if (normalized.startsWith("pk_")) {
    throw new Error(
      "Invalid STRIPE_SECRET_KEY: publishable keys are not allowed on the backend.",
    );
  }
  if (!/^(sk|rk)_(test|live)_/.test(normalized)) {
    throw new Error("Invalid STRIPE_SECRET_KEY format.");
  }
  return factory(normalized);
}
