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
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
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

function formatAmount(amountTotal, currency) {
  if (typeof amountTotal !== "number" || !currency) {
    return null;
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amountTotal / 100);
  } catch {
    return `${(amountTotal / 100).toFixed(2)} ${currency.toUpperCase()}`;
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
  if (paymentStatus === "paid" || paymentStatus === "no_payment_required") {
    return "success";
  }
  if (paymentStatus === "unpaid") {
    return "warning";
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
            Please wait while we securely confirm your checkout session with
            Stripe.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function CheckoutSuccess() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id")?.trim() || "";

  const [status, setStatus] = useState(sessionId ? "loading" : "error");
  const [errorMessage, setErrorMessage] = useState(
    sessionId
      ? ""
      : "No checkout session ID was found in the URL. We cannot verify a payment without a valid session reference.",
  );
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [verification, setVerification] = useState(null);

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    const controller = new AbortController();

    async function verifySession() {
      setStatus("loading");
      setErrorMessage("");
      setRequiresAuth(false);

      try {
        const response = await fetch(
          `/api/checkout_sessions?session_id=${encodeURIComponent(sessionId)}`,
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const payload = await response.json().catch(() => null);

        if (response.status === 401) {
          setRequiresAuth(true);
          setErrorMessage(
            payload?.error ||
              "Please sign in to verify your checkout session.",
          );
          setStatus("error");
          return;
        }

        if (!response.ok) {
          throw new Error(
            payload?.error ||
              "We could not verify this checkout session with Stripe.",
          );
        }

        setVerification(payload);
        setStatus("verified");
      } catch (error) {
        if (error?.name === "AbortError") {
          return;
        }

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Payment verification failed. Please check your account or try again.",
        );
        setStatus("error");
      }
    }

    void verifySession();

    return () => {
      controller.abort();
    };
  }, [sessionId]);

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
            For your security, Premium access is never granted from URL
            parameters alone. If your card was charged, your subscription will
            still be confirmed automatically by Stripe webhooks.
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

  const isPaid =
    verification.paymentStatus === "paid" ||
    verification.paymentStatus === "no_payment_required";
  const formattedAmount = formatAmount(
    verification.amountTotal,
    verification.currency,
  );
  const renewalDate = formatDate(verification.subscription?.currentPeriodEnd);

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
        <Badge variant={isPaid ? "success" : "warning"}>
          <ShieldCheck aria-hidden="true" />
          {isPaid ? "Payment verified" : "Verification pending"}
        </Badge>
        <CardTitle className="mt-3 text-2xl sm:text-3xl">
          {isPaid ? "Thank you for subscribing!" : "Checkout session received"}
        </CardTitle>
        <CardDescription className="max-w-lg">
          {isPaid
            ? "We verified your completed checkout session with Stripe. Below is a summary of your payment and subscription details."
            : "Your checkout session was retrieved from Stripe, and payment confirmation is still processing."}
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-5 px-6 sm:px-8">
        <div className="grid gap-3 rounded-2xl border border-border bg-muted/30 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
              Verification status
            </span>
            <Badge variant={isPaid ? "success" : "warning"}>
              {isPaid ? "Verified by Stripe" : "Awaiting confirmation"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-sm">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <CreditCard aria-hidden="true" className="size-4 text-primary" />
              Payment status
            </span>
            <Badge variant={getPaymentBadgeVariant(verification.paymentStatus)}>
              {verification.paymentStatus?.replaceAll("_", " ") || "Unknown"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-sm">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <Mail aria-hidden="true" className="size-4 text-primary" />
              Customer email
            </span>
            <span className="break-all font-medium text-foreground">
              {verification.customerEmail || "Not available"}
            </span>
          </div>

          {formattedAmount ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-sm">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-semibold text-foreground">
                {formattedAmount}
                {verification.subscription?.interval
                  ? ` / ${verification.subscription.interval}`
                  : ""}
              </span>
            </div>
          ) : null}

          <div className="flex flex-col gap-1 border-t border-border/60 pt-3 text-xs sm:flex-row sm:items-center sm:justify-between">
            <span className="text-muted-foreground">Session ID</span>
            <span className="break-all font-mono text-muted-foreground">
              {verification.sessionId}
            </span>
          </div>
        </div>

        {verification.subscription ? (
          <div className="grid gap-3 rounded-2xl border border-primary/20 bg-secondary/40 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                <Sparkles aria-hidden="true" className="size-4 text-primary" />
                Subscription details
              </p>
              <Badge
                variant={getSubscriptionBadgeVariant(
                  verification.subscription.status,
                )}
              >
                {verification.subscription.status?.replaceAll("_", " ") ||
                  "Pending"}
              </Badge>
            </div>

            <div className="grid gap-2 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-muted-foreground">Plan</span>
                <span className="font-medium capitalize text-foreground">
                  {verification.plan
                    ? `EcoCollect ${verification.plan}`
                    : "EcoCollect Premium"}
                </span>
              </div>

              {renewalDate ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <CalendarClock aria-hidden="true" className="size-4" />
                    {verification.subscription.cancelAtPeriodEnd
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
                  {verification.subscription.id}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        <div className="rounded-xl border border-border bg-card px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <strong className="text-foreground">Important:</strong> This page only
          displays your verified Stripe Checkout session status. Final Premium
          account activation is always confirmed securely on the server via
          Stripe webhooks.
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
