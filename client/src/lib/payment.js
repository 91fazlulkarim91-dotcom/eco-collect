import { z } from "zod";
import { authBaseUrl } from "@/lib/auth-client";
import { ApiRequestError } from "@/services/api-client";

const CHECKOUT_SESSION_ID_PATTERN = /^cs_[A-Za-z0-9_]+$/;

const accessTokenSchema = z.object({
  token: z.string().min(1),
});

const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

const verifiedPaymentResponseSchema = z.object({
  data: z.object({
    verified: z.literal(true),
    alreadyVerified: z.boolean(),
    payment: z
      .object({
        id: z.string(),
        sessionId: z.string().optional(),
        customerEmail: z.string().optional(),
        paymentIntent: z.string().optional(),
        amount: z.number(),
        amountTotal: z.number().optional(),
        currency: z.string(),
        status: z.string(),
        paymentStatus: z.string().optional(),
        method: z.string().optional(),
        subscriptionId: z.string().optional(),
        createdAt: z.string().optional(),
      })
      .passthrough(),
    subscription: z
      .object({
        isPremium: z.boolean(),
        subscriptionId: z.string(),
        subscriptionStatus: z.string(),
        premiumSince: z.string(),
        currentPeriodEnd: z.string().nullable(),
        cancelAtPeriodEnd: z.boolean(),
      })
      .passthrough(),
  }),
});

function getServerBaseUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SERVER_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, "").replace(/\/api$/, "");
  }
  return authBaseUrl.replace(/\/+$/, "");
}

/**
 * Requests server-side verification of a Stripe Checkout session against the Express backend.
 *
 * Security note: Returned data is strictly for displaying verification results.
 * Never use it on the client to independently grant Premium access — the backend
 * database and Stripe webhooks remain the single source of truth.
 *
 * @param {string} sessionId Stripe Checkout Session ID (cs_*)
 */
export async function checkoutVerify(sessionId) {
  const normalizedSessionId =
    typeof sessionId === "string" ? sessionId.trim() : "";

  if (
    !normalizedSessionId ||
    !CHECKOUT_SESSION_ID_PATTERN.test(normalizedSessionId)
  ) {
    throw new ApiRequestError(
      "A valid Stripe Checkout session ID is required.",
      400,
      "INVALID_SESSION_ID",
    );
  }

  const tokenResponse = await fetch(`${authBaseUrl}/api/auth/token`, {
    credentials: "include",
    cache: "no-store",
  });

  if (!tokenResponse.ok) {
    throw new ApiRequestError(
      "Your session has expired. Please sign in again.",
      401,
      "UNAUTHENTICATED",
    );
  }

  const tokenPayload = await tokenResponse.json().catch(() => null);
  const parsedToken = accessTokenSchema.safeParse(tokenPayload);
  if (!parsedToken.success) {
    throw new ApiRequestError(
      "Received an invalid authentication token response.",
      401,
      "INVALID_TOKEN_RESPONSE",
    );
  }

  const serverUrl = getServerBaseUrl();
  const response = await fetch(`${serverUrl}/api/payments/verify`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${parsedToken.data.token}`,
    },
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify({ sessionId: normalizedSessionId }),
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const parsedError = apiErrorSchema.safeParse(payload);
    throw new ApiRequestError(
      parsedError.success
        ? parsedError.data.error.message
        : "Unable to verify payment right now.",
      response.status,
      parsedError.success ? parsedError.data.error.code : undefined,
    );
  }

  const parsedResponse = verifiedPaymentResponseSchema.safeParse(payload);
  if (!parsedResponse.success) {
    throw new ApiRequestError(
      "Received an invalid payment verification response from the server.",
      502,
      "INVALID_VERIFICATION_RESPONSE",
    );
  }

  return parsedResponse.data.data;
}
