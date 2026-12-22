"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsyncResource } from "@/hooks/use-async-resource";

function AdminPageHeading({
  eyebrow = "EcoCollect administration",
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
          {eyebrow}
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

function AdminError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Card className="border-red-200">
      <CardContent className="flex flex-col items-start gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-5 text-destructive" />
          <div>
            <p className="font-semibold">We couldn’t load this data</p>
            <p className="mt-1 text-sm text-muted-foreground">{message}</p>
          </div>
        </div>
        <Button type="button" variant="outline" onClick={onRetry}>
          <RefreshCw aria-hidden="true" />
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}

function AdminEmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
      <p className="font-semibold text-foreground">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

function AdminLoadingCards({ count = 4 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading dashboard data"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {Array.from({ length: count }, (_, index) => (
        <Card key={index}>
          <CardContent className="grid gap-4 py-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-3 w-20" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function AdminStatus({ value }: { value: string }) {
  const variant =
    value === "COMPLETED" || value === "PAID" || value === "ACTIVE"
      ? "success"
      : value === "PENDING" ||
          value === "UNPAID" ||
          value === "REQUESTED" ||
          value === "APPROVED" ||
          value === "SCHEDULED" ||
          value === "ASSIGNED" ||
          value === "ACCEPTED"
        ? "warning"
        : value === "IN_PROGRESS"
          ? "secondary"
          : value === "REJECTED" || value === "CANCELLED" || value === "FAILED"
            ? "destructive"
            : "muted";

  return (
    <Badge variant={variant}>
      {value.replaceAll("_", " ").toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())}
    </Badge>
  );
}

function useAdminResource<T>(loader: () => Promise<T>) {
  return useAsyncResource(loader);
}

function formatBdt(amount: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export {
  AdminEmptyState,
  AdminError,
  AdminLoadingCards,
  AdminPageHeading,
  AdminStatus,
  formatBdt,
  formatDate,
  useAdminResource,
};
