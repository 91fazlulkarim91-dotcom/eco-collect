"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Settings2, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  fetchAuthenticatedUser,
  roleDashboardPaths,
  type UserRole,
} from "@/lib/auth-redirect";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function SettingsPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [role, setRole] = useState<UserRole | null>(null);

  useEffect(() => {
    if (!session?.user.id) {
      return;
    }
    let active = true;
    fetchAuthenticatedUser()
      .then((user) => {
        if (active) setRole(user.role);
      })
      .catch(() => {
        if (active) setRole(null);
      });
    return () => {
      active = false;
    };
  }, [session?.user.id]);

  async function handleSignOut() {
    await authClient.signOut({
      fetchOptions: { onSuccess: () => router.push("/") },
    });
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8">
        <p className="text-sm font-semibold text-primary">Account preferences</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Settings</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Manage your EcoCollect account using the existing profile, dashboard, and secure sign-in features.
        </p>
      </div>

      {isPending ? (
        <p role="status" className="text-sm text-muted-foreground">Checking your account…</p>
      ) : session?.user.id ? (
        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><UserRound aria-hidden="true" />Account</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <p><span className="text-muted-foreground">Signed in as:</span> <strong>{session.user.email ?? session.user.name ?? "EcoCollect account"}</strong></p>
              {role === "CUSTOMER" ? (
                <ButtonLink href="/dashboard/profile" variant="outline">Edit profile details</ButtonLink>
              ) : null}
              {role ? (
                <ButtonLink href={roleDashboardPaths[role]} variant="outline">Open my dashboard</ButtonLink>
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Settings2 aria-hidden="true" />Preferences</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm text-muted-foreground">
              <p>Profile details, account role, and dashboard access are managed through your existing EcoCollect account.</p>
              <p>For security, sign out on shared devices after using EcoCollect.</p>
              <button type="button" onClick={() => void handleSignOut()} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground hover:border-primary/30">
                <LogOut aria-hidden="true" />Sign out
              </button>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardHeader><CardTitle>Sign in to manage settings</CardTitle></CardHeader>
          <CardContent className="grid gap-4 text-sm text-muted-foreground">
            <p>Sign in to view account information and access your dashboard settings.</p>
            <ButtonLink href="/login" variant="default">Sign in</ButtonLink>
          </CardContent>
        </Card>
      )}
    </main>
  );
}

export { SettingsPage };
