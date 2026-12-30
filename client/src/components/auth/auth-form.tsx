"use client";

import { ArrowRight, Globe2, Leaf, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import {
  fetchAuthenticatedUser,
  roleDashboardPaths,
} from "@/lib/auth-redirect";
import {
  getRoleMismatchMessage,
  parseAuthRole,
} from "@/lib/auth-role";

type AuthFormProps = {
  mode: "login" | "register";
};

function AuthForm({ mode }: AuthFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedRole = parseAuthRole(searchParams.get("role"));
  const invalidSelectedRole = searchParams.get("role") && !selectedRole;
  const registrationDisabledNotice =
    searchParams.get("notice") === "registration-disabled";
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [verifiedSessionUserId, setVerifiedSessionUserId] = useState("");
  const isRegister = mode === "register";
  const sessionUserId = session?.user.id;

  useEffect(() => {
    if (invalidSelectedRole) {
      if (sessionUserId) void authClient.signOut();
      return;
    }
    if (sessionPending || !sessionUserId) return;
    let active = true;
    void fetchAuthenticatedUser()
      .then((currentUser) => {
        if (!active) return;
        setVerifiedSessionUserId(sessionUserId);
        if (selectedRole && currentUser.role !== selectedRole) {
          void authClient.signOut();
          setErrorMessage(
            getRoleMismatchMessage(currentUser.role, selectedRole) ??
              "This account does not match the selected role.",
          );
          return;
        }
        router.replace(roleDashboardPaths[currentUser.role]);
      })
      .catch(() => {
        if (active) setVerifiedSessionUserId(sessionUserId);
      });
    return () => {
      active = false;
    };
  }, [invalidSelectedRole, router, selectedRole, sessionPending, sessionUserId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const passwordConfirmation = String(formData.get("confirmPassword") ?? "");
    const phone = String(formData.get("phone") ?? "").trim();

    try {
      if (isRegister && password !== passwordConfirmation) {
        setErrorMessage("Passwords do not match.");
        return;
      }
      const result = isRegister
        ? await authClient.signUp.email({
            name,
            email,
            password,
            phone,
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
      if (selectedRole && currentUser.role !== selectedRole) {
        await authClient.signOut();
        setErrorMessage(
          getRoleMismatchMessage(currentUser.role, selectedRole) ??
            "This account does not match the selected role.",
        );
        return;
      }
      if (isRegister) {
        setSuccessMessage("Account created successfully. Redirecting…");
        await new Promise((resolve) => window.setTimeout(resolve, 700));
      }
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

  // Keep the public registration form visible while the shared session query
  // runs. Only wait for role verification when a signed-in user is detected.
  if (sessionUserId && verifiedSessionUserId !== sessionUserId) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="grid min-h-48 place-items-center text-sm text-muted-foreground">
          Checking your EcoCollect account…
        </CardContent>
      </Card>
    );
  }

  if (isRegister && selectedRole && selectedRole !== "CUSTOMER") {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Authorized account required</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm text-muted-foreground">
          <p>
            {selectedRole} accounts are not publicly registerable. Use an authorized account to sign in.
          </p>
          <Link href={`/login?role=${selectedRole}`} className="font-semibold text-primary hover:underline">
            Sign in as {selectedRole.toLowerCase()}
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (invalidSelectedRole) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader><CardTitle>Invalid account role</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          The selected role is invalid. Return to the navbar and choose Customer, Operator, or Admin.
        </CardContent>
      </Card>
    );
  }

  async function handleGoogleSignIn() {
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: selectedRole
          ? `/auth/callback?role=${selectedRole}`
          : "/auth/callback",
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
          {selectedRole ? `${selectedRole.toLowerCase()} ${isRegister ? "registration" : "login"}` : isRegister ? "Join your community" : "Welcome back"}
        </CardTitle>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {registrationDisabledNotice
            ? "Operator and Admin accounts are not publicly registerable. Sign in with an authorized account."
            : isRegister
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
          {isRegister ? (
            <FormField
              label="Confirm password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          ) : null}
          {isRegister ? (
            <FormField
              label="Phone number"
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              minLength={7}
              maxLength={30}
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
            minLength={isRegister ? 12 : 8}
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
          {successMessage ? (
            <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
              {successMessage}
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
