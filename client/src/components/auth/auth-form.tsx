"use client";

import { ArrowRight, Globe2, Leaf, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import {
  fetchAuthenticatedUser,
  roleDashboardPaths,
} from "@/lib/auth-redirect";

type AuthFormProps = {
  mode: "login" | "register";
};

function AuthForm({ mode }: AuthFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const router = useRouter();
  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      const result = isRegister
        ? await authClient.signUp.email({
            name,
            email,
            password,
            callbackURL: "/",
          })
        : await authClient.signIn.email({
            email,
            password,
            callbackURL: "/",
          });

      if (result.error) {
        setErrorMessage(result.error.message || "We couldn’t complete that request.");
        return;
      }

      const currentUser = await fetchAuthenticatedUser();
      router.replace(roleDashboardPaths[currentUser.role]);
      router.refresh();
    } catch {
      setErrorMessage(
        "We couldn’t verify your account with the authentication service. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/auth/callback",
      });

      if (result.error) {
        setErrorMessage(result.error.message || "Google sign-in is unavailable.");
        setIsSubmitting(false);
      }
    } catch {
      setErrorMessage("We couldn’t start Google sign-in. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-md shadow-[0_24px_70px_-44px_rgba(15,23,42,0.4)]">
      <CardHeader className="items-center text-center">
        <span className="mb-2 grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
          <Leaf aria-hidden="true" className="size-6" />
        </span>
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
          EcoCollect
        </p>
        <CardTitle className="text-2xl">
          {isRegister ? "Join your community" : "Welcome back"}
        </CardTitle>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {isRegister
            ? "Create an account to get started with EcoCollect."
            : "Sign in to continue to your EcoCollect account."}
        </p>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          {isRegister ? (
            <FormField
              label="Full name"
              name="name"
              autoComplete="name"
              required
              maxLength={100}
            />
          ) : null}
          <FormField
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <FormField
            label="Password"
            name="password"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={8}
            required
          />
          {errorMessage ? (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
            >
              {errorMessage}
            </p>
          ) : null}
          <Button type="submit" className="mt-1 w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : null}
            {isSubmitting
              ? "Please wait…"
              : isRegister
                ? "Create account"
                : "Sign in"}
            {!isSubmitting ? <ArrowRight aria-hidden="true" /> : null}
          </Button>
        </form>
        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <p className="relative mx-auto w-fit bg-card px-3 text-xs text-muted-foreground">
            or continue with
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={isSubmitting}
          onClick={() => void handleGoogleSignIn()}
        >
          <Globe2 aria-hidden="true" />
          Continue with Google
        </Button>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          {isRegister ? "Already have an account?" : "New to EcoCollect?"}{" "}
          <Link
            href={isRegister ? "/login" : "/register"}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export { AuthForm };
