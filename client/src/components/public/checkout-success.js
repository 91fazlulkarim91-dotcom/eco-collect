"use client";

import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  LoaderCircle,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { checkoutVerify } from "@/lib/payment";
import { ApiRequestError } from "@/services/api-client";

function formatPaymentAmount(payment) {
  const currency = payment?.currency;
  const amount =
    typeof payment?.amountTotal === "number"
      ? payment.amountTotal / 100
      : typeof payment?.amount === "number"
        ? payment.amount
        : null;

  if (amount === null || !currency) {
    return null;
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency.toUpperCase()}`;
  }
}

function formatDate(isoString) {
  if (!isoString) {
    return null;
  }

  try {
    return new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
    }).format(new Date(isoString));
  } catch {
    return null;
  }
}

function getPaymentBadgeVariant(paymentStatus) {
  const normalized = paymentStatus?.toLowerCase();
  if (normalized === "paid" || normalized === "no_payment_required") {
    return "success";
  }
  if (normalized === "unpaid" || normalized === "pending") {
    return "warning";
  }
  if (normalized === "failed") {
    return "destructive";
  }
  return "muted";
}

function getSubscriptionBadgeVariant(status) {
  if (status === "active" || status === "trialing") {
    return "success";
  }
  if (status === "incomplete" || status === "past_due") {
    return "warning";
  }
  if (status === "canceled" || status === "unpaid") {
    return "destructive";
  }
  return "muted";
}

function CheckoutSuccessFallback() {
  return (
    <Card className="mx-auto w-full max-w-2xl">
      <CardContent className="flex flex-col items-center gap-4 px-6 py-14 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
          <LoaderCircle aria-hidden="true" className="size-7 animate-spin" />
        </span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Verifying your payment…
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Please wait while our backend securely verifies your Stripe Checkout
            session and confirms your subscription status.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function CheckoutSuccess() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id")?.trim() || "";
  const { refetch: refetchSession } = authClient.useSession();

  const [status, setStatus] = useState(sessionId ? "loading" : "error");
  const [errorMessage, setErrorMessage] = useState(
    sessionId
      ? ""
      : "No checkout session ID was found in the URL. We cannot verify a payment without a valid session reference.",
  );
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [verification, setVerification] = useState(null);

  // Prevent duplicate POST /api/payments/verify requests for the same session ID
  // (e.g., React Strict Mode double effect invocation or unrelated re-renders).
  const verifiedSessionRef = useRef("");

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    if (verifiedSessionRef.current === sessionId) {
      return;
    }
    verifiedSessionRef.current = sessionId;

    let isMounted = true;

    async function verifyWithBackend() {
      try {
        const result = await checkoutVerify(sessionId);

        if (!isMounted) {
          return;
        }

        setVerification(result);
        setStatus("verified");

        // Refresh authenticated user session & server-rendered data after backend confirmation.
        try {
          if (typeof refetchSession === "function") {
            await refetchSession();
          }
        } catch {
          // Non-fatal: backend state is already confirmed; user session will refresh on next navigation.
        }
        router.refresh();
      } catch (error) {
        if (!isMounted) {
          return;
        }

        if (error instanceof ApiRequestError && error.status === 401) {
          setRequiresAuth(true);
          setErrorMessage(
            error.message || "Please sign in to verify your checkout session.",
          );
        } else {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Payment verification failed. Please check your account or try again.",
          );
        }

        setVerification(null);
        setStatus("error");
      }
    }

    void verifyWithBackend();

    return () => {
      isMounted = false;
    };
  }, [refetchSession, router, sessionId]);

  if (!sessionId) {
    return (
      <Card className="mx-auto w-full max-w-2xl border-red-200">
        <CardHeader className="items-center px-6 pt-10 text-center sm:px-8">
          <span className="mb-2 grid size-14 place-items-center rounded-2xl bg-red-50 text-destructive">
            <AlertCircle aria-hidden="true" className="size-7" />
          </span>
          <Badge variant="destructive">Verification failed</Badge>
          <CardTitle className="mt-3 text-2xl">
            We couldn&apos;t verify your payment
          </CardTitle>
          <CardDescription className="max-w-lg">
            No checkout session ID was found in the URL. We cannot verify a
            payment without a valid session reference.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6 sm:px-8">
          <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            For your security, Premium access is never granted from the Stripe
            redirect URL alone. If your payment succeeded, our webhook handler
            will finish activating your subscription automatically.
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:justify-center sm:px-8">
          <ButtonLink href="/pricing" variant="outline" size="lg">
            Back to pricing
          </ButtonLink>
          <ButtonLink href="/dashboard" variant="ghost" size="lg">
            Go to dashboard
          </ButtonLink>
        </CardFooter>
      </Card>
    );
  }

  if (status === "loading") {
    return <CheckoutSuccessFallback />;
  }

  if (status === "error" || !verification) {
    return (
      <Card className="mx-auto w-full max-w-2xl border-red-200">
        <CardHeader className="items-center px-6 pt-10 text-center sm:px-8">
          <span className="mb-2 grid size-14 place-items-center rounded-2xl bg-red-50 text-destructive">
            <AlertCircle aria-hidden="true" className="size-7" />
          </span>
          <Badge variant="destructive">Verification failed</Badge>
          <CardTitle className="mt-3 text-2xl">
            We couldn&apos;t verify your payment
          </CardTitle>
          <CardDescription className="max-w-lg">{errorMessage}</CardDescription>
        </CardHeader>
        <CardContent className="px-6 sm:px-8">
          <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            For your security, Premium access is never granted from the Stripe
            redirect URL alone. If your payment succeeded, our webhook handler
            will finish activating your subscription automatically.
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:justify-center sm:px-8">
          {requiresAuth ? (
            <ButtonLink href="/login" size="lg">
              Sign in to verify
              <ArrowRight aria-hidden="true" />
            </ButtonLink>
          ) : null}
          <ButtonLink href="/pricing" variant="outline" size="lg">
            Back to pricing
          </ButtonLink>
          <ButtonLink href="/dashboard" variant="ghost" size="lg">
            Go to dashboard
          </ButtonLink>
        </CardFooter>
      </Card>
    );
  }

  const { payment, subscription } = verification;
  const isConfirmedPremium = Boolean(
    verification.verified &&
      subscription?.isPremium &&
      (subscription.subscriptionStatus === "active" ||
        subscription.subscriptionStatus === "trialing"),
  );
  const formattedAmount = formatPaymentAmount(payment);
  const renewalDate = formatDate(subscription?.currentPeriodEnd);
  const premiumSinceDate = formatDate(subscription?.premiumSince);

  return (
    <Card className="mx-auto w-full max-w-2xl overflow-hidden border-primary/20 shadow-[0_24px_60px_-34px_rgba(22,101,52,0.3)]">
      <div
        aria-hidden="true"
        className="h-1.5 w-full bg-gradient-to-r from-primary via-emerald to-primary"
      />
      <CardHeader className="items-center px-6 pt-9 text-center sm:px-8">
        <span className="mb-2 grid size-16 place-items-center rounded-2xl bg-secondary text-primary">
          <CheckCircle2 aria-hidden="true" className="size-8" />
        </span>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge variant="success">
            <ShieldCheck aria-hidden="true" />
            {verification.alreadyVerified
              ? "Already verified"
              : "Payment verified"}
          </Badge>
          {isConfirmedPremium ? (
            <Badge variant="default">
              <Sparkles aria-hidden="true" />
              Premium active
            </Badge>
          ) : null}
        </div>
        <CardTitle className="mt-3 text-2xl sm:text-3xl">
          {isConfirmedPremium
            ? "Welcome to EcoCollect Premium!"
            : "Payment verification received"}
        </CardTitle>
        <CardDescription className="max-w-lg">
          {isConfirmedPremium
            ? "Your backend account has been confirmed and upgraded to Premium."
            : "Your payment record was retrieved from our backend. Premium features will reflect once your subscription is active."}
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-5 px-6 sm:px-8">
        <div className="grid gap-3 rounded-2xl border border-border bg-muted/30 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
              Verification status
            </span>
            <Badge variant="success">
              {verification.alreadyVerified
                ? "Previously verified"
                : "Confirmed by server"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-sm">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <CreditCard aria-hidden="true" className="size-4 text-primary" />
              Payment status
            </span>
            <Badge
              variant={getPaymentBadgeVariant(
                payment.paymentStatus ?? payment.status,
              )}
            >
              {(payment.paymentStatus ?? payment.status)?.replaceAll("_", " ") ||
                "Paid"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-sm">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <Mail aria-hidden="true" className="size-4 text-primary" />
              Customer email
            </span>
            <span className="break-all font-medium text-foreground">
              {payment.customerEmail || "Not available"}
            </span>
          </div>

          {formattedAmount ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-sm">
              <span className="text-muted-foreground">Amount paid</span>
              <span className="font-semibold text-foreground">
                {formattedAmount}
              </span>
            </div>
          ) : null}

          <div className="flex flex-col gap-1 border-t border-border/60 pt-3 text-xs sm:flex-row sm:items-center sm:justify-between">
            <span className="text-muted-foreground">Session ID</span>
            <span className="break-all font-mono text-muted-foreground">
              {payment.sessionId || sessionId}
            </span>
          </div>
        </div>

        <div className="grid gap-3 rounded-2xl border border-primary/20 bg-secondary/40 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
              <Sparkles aria-hidden="true" className="size-4 text-primary" />
              Subscription details
            </p>
            <Badge
              variant={getSubscriptionBadgeVariant(
                subscription.subscriptionStatus,
              )}
            >
              {subscription.subscriptionStatus?.replaceAll("_", " ") ||
                "Pending"}
            </Badge>
          </div>

          <div className="grid gap-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-muted-foreground">Account tier</span>
              <span className="font-semibold text-foreground">
                {isConfirmedPremium ? "Premium" : "Standard"}
              </span>
            </div>

            {premiumSinceDate ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-muted-foreground">Premium since</span>
                <span className="font-medium text-foreground">
                  {premiumSinceDate}
                </span>
              </div>
            ) : null}

            {renewalDate ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-muted-foreground">
                  <CalendarClock aria-hidden="true" className="size-4" />
                  {subscription.cancelAtPeriodEnd
                    ? "Access until"
                    : "Next renewal"}
                </span>
                <span className="font-medium text-foreground">
                  {renewalDate}
                </span>
              </div>
            ) : null}

            <div className="flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:justify-between">
              <span className="text-muted-foreground">Subscription ID</span>
              <span className="break-all font-mono text-muted-foreground">
                {subscription.subscriptionId}
              </span>
            </div>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:justify-end sm:px-8">
        <ButtonLink href="/pricing" variant="outline" size="lg">
          View plans
        </ButtonLink>
        <ButtonLink href="/dashboard" size="lg">
          Go to dashboard
          <ArrowRight aria-hidden="true" />
        </ButtonLink>
      </CardFooter>
    </Card>
  );
}

export { CheckoutSuccess, CheckoutSuccessFallback };
