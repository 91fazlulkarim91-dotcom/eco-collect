import "dotenv/config";
import { env } from "./env.js";
import { createStripeClient } from "./stripe-client.js";

export const stripe = createStripeClient(env.stripeSecretKey);

export default stripe;
