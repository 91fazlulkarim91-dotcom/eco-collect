import Stripe from "stripe";

if (typeof window !== "undefined") {
  throw new Error(
    "lib/stripe.js must only be imported in server-side code. Do not import it in Client Components."
  );
}

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey) {
  throw new Error(
    "Missing STRIPE_SECRET_KEY environment variable. Add it to your server environment before using Stripe."
  );
}

if (stripeSecretKey.startsWith("pk_")) {
  throw new Error(
    "Invalid STRIPE_SECRET_KEY: received a publishable key (pk_*). Use your Stripe secret key (sk_*) on the server only."
  );
}

const globalForStripe = globalThis;

/**
 * Reusable server-side Stripe SDK client.
 * Cached on globalThis in development to avoid creating duplicate instances during hot reloads.
 * Never import this module in browser or Client Component code.
 */
export const stripe =
  globalForStripe.__ecocollectStripe ??
  new Stripe(stripeSecretKey, {
    appInfo: {
      name: "EcoCollect",
    },
  });

if (process.env.NODE_ENV !== "production") {
  globalForStripe.__ecocollectStripe = stripe;
}

export default stripe;
