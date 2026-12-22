"use client";

import { useCallback, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/input";
import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  fetchCustomerProfile,
  updateCustomerProfile,
} from "@/services/customer-api";
import {
  CustomerError,
  CustomerPageHeading,
  formatDate,
} from "./customer-shared";

function CustomerProfile() {
  const loadProfile = useCallback(() => fetchCustomerProfile(), []);
  const { data: profile, loading, error, reload } = useAsyncResource(loadProfile);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSaving(true);
    setSaveError("");
    setNotice("");
    try {
      await updateCustomerProfile({
        name: String(formData.get("name") ?? "").trim(),
        phone: String(formData.get("phone") ?? "").trim(),
      });
      setNotice("Your profile has been updated.");
      reload();
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <CustomerPageHeading
        title="Your profile"
        description="Manage the contact details attached to your EcoCollect account."
      />
      {loading ? (
        <Card><CardContent className="grid gap-4 p-6"><div className="h-5 w-40 animate-pulse rounded bg-muted" /><div className="h-11 animate-pulse rounded-xl bg-muted" /><div className="h-11 animate-pulse rounded-xl bg-muted" /></CardContent></Card>
      ) : error ? (
        <CustomerError message={error} onRetry={reload} />
      ) : profile ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Card>
            <CardHeader>
              <CardTitle>Personal details</CardTitle>
              <p className="text-sm text-muted-foreground">
                Your email is verified by your sign-in provider and cannot be changed here.
              </p>
            </CardHeader>
            <CardContent>
              <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
                <FormField
                  label="Full name"
                  name="name"
                  defaultValue={profile.name}
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                />
                <FormField
                  label="Email address"
                  type="email"
                  value={profile.email}
                  readOnly
                  className="opacity-80"
                  hint="Email changes require a separate verification flow."
                />
                <FormField
                  label="Phone number (optional)"
                  name="phone"
                  type="tel"
                  defaultValue={profile.phone}
                  minLength={7}
                  maxLength={30}
                  autoComplete="tel"
                  hint="Include your country code if you want collectors to contact you."
                />
                {notice ? (
                  <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm text-primary">{notice}</p>
                ) : null}
                {saveError ? (
                  <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{saveError}</p>
                ) : null}
                <div className="flex justify-end border-t border-border pt-4">
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving…" : "Save profile"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
          <Card className="h-fit">
            <CardHeader><CardTitle>Account information</CardTitle></CardHeader>
            <CardContent className="grid gap-4 text-sm">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Role</p>
                <p className="mt-1 font-medium">Customer</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Member since</p>
                <p className="mt-1 font-medium">{formatDate(profile.createdAt)}</p>
              </div>
              <p className="border-t border-border pt-4 leading-relaxed text-muted-foreground">
                EcoCollect uses your verified account identity to keep collection requests and payment history private to you.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

export { CustomerProfile };
