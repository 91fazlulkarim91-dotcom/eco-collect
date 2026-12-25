"use client";

import {
  AlertCircle,
  ArrowRight,
  Check,
  CreditCard,
  LoaderCircle,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";

const FREE_FEATURES = [
  "Standard waste pickup request scheduling",
  "Browse active waste categories & rates",
  "Pickup status tracking & notifications",
  "Invoice & payment history dashboard",
];

const PREMIUM_FEATURES = [
  "Priority pickup scheduling & faster dispatch",
  "Unlimited monthly collection requests",
  "Detailed recycling & CO₂ impact analytics",
  "Dedicated eco-assistant AI recommendations",
  "Automated renewal reminders & billing portal",
  "Priority customer support",
];

const TRUST_HIGHLIGHTS = [
  {
    icon: Lock,
    title: "Secure Stripe Checkout",
    description:
      "Your payment details are processed directly by Stripe — EcoCollect never stores your card information.",
  },
  {
    icon: RefreshCw,
    title: "Cancel anytime",
    description:
      "Manage or cancel your subscription whenever you like with no lock-in contracts or hidden fees.",
  },
  {
    icon: ShieldCheck,
    title: "Server-verified pricing",
    description:
      "Final billing amounts are always calculated and verified by Stripe on the server before payment.",
  },
];

// Display metadata only — the backend strictly resolves the real Stripe Price ID
// from server-side environment variables and never trusts frontend pricing.
const PREMIUM_PLAN = {
  id: "monthly",
  name: "Premium",
  priceDisplay: "$9.99",
  intervalLabel: "month",
};

function PricingPlans() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [requiresAuth, setRequiresAuth] = useState(false);
  const isSubmittingRef = useRef(false);

  async function handleSubscribe() {
    if (isSubmittingRef.current || isLoading || isPending) {
      return;
    }

    setErrorMessage("");
    setRequiresAuth(false);

    if (!session?.user) {
      setRequiresAuth(true);
      setErrorMessage("Please sign in to subscribe to the Premium plan.");
      router.push("/login");
      return;
    }

    isSubmittingRef.current = true;
    setIsLoading(true);

    try {
      const response = await fetch("/api/checkout_sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ plan: PREMIUM_PLAN.id }),
      });

      const payload = await response.json().catch(() => null);

      if (response.status === 401) {
        setRequiresAuth(true);
        setErrorMessage(
          payload?.error || "Your session has expired. Please sign in again.",
        );
        isSubmittingRef.current = false;
        setIsLoading(false);
        return;
      }

      if (!response.ok) {
        throw new Error(
          payload?.error ||
            "We couldn't start checkout right now. Please try again.",
        );
      }

      const checkoutUrl = payload?.url;
      if (
        typeof checkoutUrl !== "string" ||
        !checkoutUrl.startsWith("https://")
      ) {
        throw new Error(
          "Received an invalid checkout link from the server. Please try again.",
        );
      }

      // Keep the lock active while the browser navigates to Stripe Checkout.
      window.location.assign(checkoutUrl);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while starting checkout. Please try again.",
      );
      isSubmittingRef.current = false;
      setIsLoading(false);
    }
  }

  return (
    <div className="grid gap-12">
      <div className="mx-auto grid w-full max-w-5xl gap-6 lg:grid-cols-2 lg:items-stretch">
        {/* Free Starter Plan */}
        <Card className="flex flex-col shadow-none transition duration-300 hover:-translate-y-1 hover:shadow-lg">
          <CardHeader className="p-6 sm:p-8">
            <Badge variant="muted">Community</Badge>
            <CardTitle className="mt-4 text-2xl">Standard</CardTitle>
            <CardDescription className="mt-1">
              Everything you need to start responsible waste collection at home.
            </CardDescription>
            <div className="mt-6 flex items-baseline gap-1.5">
              <span className="text-4xl font-semibold tracking-tight text-foreground">
                $0
              </span>
              <span className="text-sm font-medium text-muted-foreground">
                / month
              </span>
            </div>
          </CardHeader>

          <CardContent className="flex-1 px-6 sm:px-8">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Included features
            </p>
            <ul className="grid gap-3">
              {FREE_FEATURES.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-3 text-sm text-muted-foreground"
                >
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-muted text-foreground">
                    <Check aria-hidden="true" className="size-3.5" />
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </CardContent>

          <CardFooter className="border-t-0 px-6 pb-6 pt-2 sm:px-8 sm:pb-8">
            <ButtonLink
              href={session?.user ? "/dashboard" : "/register"}
              variant="outline"
              size="lg"
              className="w-full"
            >
              {session?.user ? "Go to dashboard" : "Get started free"}
              <ArrowRight aria-hidden="true" />
            </ButtonLink>
          </CardFooter>
        </Card>

        {/* Premium Subscription Plan */}
        <Card className="relative flex flex-col overflow-hidden border-2 border-primary bg-card shadow-[0_24px_60px_-32px_rgba(22,101,52,0.35)] transition duration-300 hover:-translate-y-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary via-emerald to-primary"
          />
          <CardHeader className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="default">
                <Sparkles aria-hidden="true" />
                Most Popular
              </Badge>
              <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                Monthly billing
              </span>
            </div>
            <CardTitle className="mt-4 text-2xl">{PREMIUM_PLAN.name}</CardTitle>
            <CardDescription className="mt-1">
              Designed for households and organizations that want priority
              pickups and deeper sustainability insights.
            </CardDescription>
            <div className="mt-6 flex items-baseline gap-1.5">
              <span className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                {PREMIUM_PLAN.priceDisplay}
              </span>
              <span className="text-sm font-medium text-muted-foreground">
                / {PREMIUM_PLAN.intervalLabel}
              </span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Billed {PREMIUM_PLAN.intervalLabel}ly via Stripe Checkout. Cancel
              anytime.
            </p>
          </CardHeader>

          <CardContent className="flex-1 px-6 sm:px-8">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-primary">
              Everything in Standard, plus
            </p>
            <ul className="grid gap-3">
              {PREMIUM_FEATURES.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-3 text-sm text-foreground"
                >
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                    <Check aria-hidden="true" className="size-3.5" />
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            {errorMessage ? (
              <div
                role="alert"
                className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-destructive"
                />
                <div className="min-w-0 flex-1">
                  <p>{errorMessage}</p>
                  {requiresAuth ? (
                    <ButtonLink
                      href="/login"
                      variant="link"
                      size="xs"
                      className="mt-1 h-auto px-0 text-red-900"
                    >
                      Sign in to continue
                      <ArrowRight aria-hidden="true" />
                    </ButtonLink>
                  ) : null}
                </div>
              </div>
            ) : null}
          </CardContent>

          <CardFooter className="flex-col items-stretch gap-3 border-t border-border/70 bg-secondary/30 px-6 py-5 sm:px-8 sm:py-6">
            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={isLoading || isPending}
              aria-busy={isLoading}
              onClick={() => void handleSubscribe()}
            >
              {isLoading ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="animate-spin"
                  />
                  Redirecting to checkout…
                </>
              ) : isPending ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="animate-spin"
                  />
                  Checking account…
                </>
              ) : (
                <>
                  <CreditCard aria-hidden="true" />
                  Subscribe Now
                  <ArrowRight
                    aria-hidden="true"
                    className="transition-transform group-hover/button:translate-x-1"
                  />
                </>
              )}
            </Button>
            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <Lock aria-hidden="true" className="size-3.5" />
              {session?.user
                ? `Subscribing as ${session.user.email}`
                : "Sign in required before redirecting to Stripe Checkout"}
            </p>
          </CardFooter>
        </Card>
      </div>

      {/* Trust highlights */}
      <div className="mx-auto grid w-full max-w-5xl gap-4 sm:grid-cols-3">
        {TRUST_HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
          <Card key={title} className="shadow-none">
            <CardContent className="flex flex-col gap-3 p-5 sm:p-6">
              <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export { PricingPlans };
