import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_API_BASE_URL = "http://localhost:4000/api";
const DEFAULT_APP_URL = "http://localhost:3000";

function getAuthBaseUrl() {
  const apiBaseUrl = (
    process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_BASE_URL
  ).replace(/\/+$/, "");

  return apiBaseUrl.replace(/\/api$/, "");
}

function getAppUrl() {
  const rawUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (rawUrl) {
    return new URL(rawUrl).origin;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Missing NEXT_PUBLIC_APP_URL environment variable.");
  }

  return DEFAULT_APP_URL;
}

/**
 * Resolves the Stripe Price ID strictly from server-side environment variables.
 * Never trusts arbitrary price amounts or unallowlisted price IDs from the client.
 */
function resolveAllowedPlan(body) {
  const plans = {
    monthly: process.env.STRIPE_PRICE_ID_MONTHLY || process.env.STRIPE_PRICE_ID,
    yearly: process.env.STRIPE_PRICE_ID_YEARLY,
  };

  const requestedPlan =
    typeof body?.plan === "string" ? body.plan.trim().toLowerCase() : undefined;
  const requestedPriceId =
    typeof body?.priceId === "string" ? body.priceId.trim() : undefined;

  if (requestedPlan !== undefined) {
    if (!Object.prototype.hasOwnProperty.call(plans, requestedPlan)) {
      return { error: "Invalid subscription plan selected.", status: 400 };
    }

    const priceId = plans[requestedPlan];
    if (!priceId) {
      return {
        error: `Subscription plan "${requestedPlan}" is not configured on the server.`,
        status: 500,
      };
    }

    if (!priceId.startsWith("price_")) {
      return {
        error: "Server Stripe Price ID is misconfigured.",
        status: 500,
      };
    }

    if (requestedPriceId !== undefined && requestedPriceId !== priceId) {
      return {
        error: "Provided priceId does not match the selected plan.",
        status: 400,
      };
    }

    return { plan: requestedPlan, priceId };
  }

  if (requestedPriceId !== undefined) {
    const matchedEntry = Object.entries(plans).find(
      ([, configuredPriceId]) =>
        configuredPriceId && configuredPriceId === requestedPriceId,
    );

    if (!matchedEntry) {
      return { error: "Invalid or unsupported subscription price.", status: 400 };
    }

    const [plan, priceId] = matchedEntry;
    if (!priceId.startsWith("price_")) {
      return {
        error: "Server Stripe Price ID is misconfigured.",
        status: 500,
      };
    }

    return { plan, priceId };
  }

  if (plans.monthly && plans.monthly.startsWith("price_")) {
    return { plan: "monthly", priceId: plans.monthly };
  }

  const configuredCount = Object.values(plans).filter(Boolean).length;
  if (configuredCount === 0) {
    return {
      error: "Stripe subscription prices are not configured on the server.",
      status: 500,
    };
  }

  return { error: "A valid subscription plan must be selected.", status: 400 };
}

/**
 * Authenticates the caller using the existing Better Auth backend session.
 * Never trusts userId, email, or role values sent in the request body.
 */
async function getAuthenticatedUser(request) {
  const cookieHeader = request.headers.get("cookie");

  if (!cookieHeader) {
    return {
      error: "Authentication required. Please sign in to continue.",
      status: 401,
    };
  }

  const authBaseUrl = getAuthBaseUrl();
  const sessionResponse = await fetch(`${authBaseUrl}/api/auth/get-session`, {
    method: "GET",
    headers: {
      cookie: cookieHeader,
    },
    cache: "no-store",
  });

  if (!sessionResponse.ok) {
    return {
      error: "Unable to verify your session. Please sign in again.",
      status: 401,
    };
  }

  const sessionData = await sessionResponse.json().catch(() => null);
  const user = sessionData?.user;
  const session = sessionData?.session;

  if (!session?.id || typeof user?.id !== "string" || !user.id.trim()) {
    return {
      error: "Authentication required. Please sign in to continue.",
      status: 401,
    };
  }

  if (user.isActive === false) {
    return {
      error: "This account is deactivated.",
      status: 403,
    };
  }

  if (typeof user.email !== "string" || !user.email.trim()) {
    return {
      error: "Authenticated account does not have a valid email address.",
      status: 400,
    };
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
    },
  };
}

export async function POST(request) {
  try {
    const authResult = await getAuthenticatedUser(request);
    if (authResult.error) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status },
      );
    }

    const { user } = authResult;

    let body = {};
    const rawBody = await request.text();
    if (rawBody.trim().length > 0) {
      try {
        const parsed = JSON.parse(rawBody);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return NextResponse.json(
            { error: "Request body must be a JSON object." },
            { status: 400 },
          );
        }
        body = parsed;
      } catch {
        return NextResponse.json(
          { error: "Request body is not valid JSON." },
          { status: 400 },
        );
      }
    }

    const planResult = resolveAllowedPlan(body);
    if (planResult.error) {
      return NextResponse.json(
        { error: planResult.error },
        { status: planResult.status },
      );
    }

    const { plan, priceId } = planResult;
    const appUrl = getAppUrl();

    const successUrl =
      process.env.STRIPE_SUCCESS_URL ||
      `${appUrl}/dashboard/subscription?status=success&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl =
      process.env.STRIPE_CANCEL_URL ||
      `${appUrl}/dashboard/subscription?status=cancelled`;

    // Dynamically import server-side Stripe client so builds don't fail
    // if runtime secrets are injected only at deploy/runtime.
    const { stripe } = await import("@/lib/stripe");

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      customer_email: user.email,
      client_reference_id: user.id,
      metadata: {
        userId: user.id,
        plan,
      },
      subscription_data: {
        metadata: {
          userId: user.id,
          plan,
        },
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
    });

    if (!session?.url) {
      return NextResponse.json(
        { error: "Failed to generate Stripe Checkout URL." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        sessionId: session.id,
        url: session.url,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to create Stripe Checkout session:", error);

    if (error?.type === "StripeInvalidRequestError") {
      return NextResponse.json(
        { error: "Unable to create checkout session with the provided configuration." },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Unable to create checkout session. Please try again later." },
      { status: 500 },
    );
  }
}
