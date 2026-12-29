import "dotenv/config";
import Stripe from "stripe";
import { env } from "./env.js";

const stripeSecretKey = env.stripeSecretKey?.trim();

if (!stripeSecretKey) {
  throw new Error(
    "Missing STRIPE_SECRET_KEY environment variable. Add it to server/.env before using Stripe.",
  );
}

if (stripeSecretKey.startsWith("pk_")) {
  throw new Error(
    "Invalid STRIPE_SECRET_KEY: received a publishable key (pk_*). Use your Stripe secret key (sk_*) on the backend only.",
  );
}

/**
 * Reusable Stripe SDK instance for the EcoCollect Express backend.
 * Exported as a single module-level instance to avoid duplicate clients.
 */
export const stripe = new Stripe(stripeSecretKey, {
  appInfo: {
    name: "EcoCollect API",
  },
});

export default stripe;
