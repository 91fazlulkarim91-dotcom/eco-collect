"use client";

import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  ClipboardList,
  Coins,
  PackageCheck,
  PackagePlus,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type TableColumn } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  fetchCustomerDashboardSummary,
  type CustomerDashboardSummary,
  type CustomerRequest,
} from "@/services/customer-api";
import {
  CustomerEmpty,
  CustomerError,
  CustomerPageHeading,
  CustomerStatus,
  formatBdt,
  formatDate,
} from "./customer-shared";

const requestColumns: TableColumn<CustomerRequest>[] = [
  {
    id: "request",
    header: "Request",
    cell: (request) => (
      <div>
        <p className="font-semibold">{request.requestNumber}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {request.items?.map((item) => item.categorySnapshot.name).join(", ") ??
            request.categorySnapshot.name}
        </p>
      </div>
    ),
  },
  {
    id: "pickup",
    header: "Pickup",
    cell: (request) => (
      <span className="whitespace-nowrap text-muted-foreground">
        {formatDate(request.requestedPickupAt)}
      </span>
    ),
  },
  {
    id: "amount",
    header: "Estimate",
    cell: (request) => formatBdt(request.totalPrice),
  },
  {
    id: "status",
    header: "Status",
    cell: (request) => <CustomerStatus value={request.status} />,
  },
  {
    id: "details",
    header: "",
    className: "text-right",
    cell: (request) => (
      <Link
        href={`/dashboard/requests/${encodeURIComponent(request.id)}`}
        className="whitespace-nowrap font-semibold text-primary hover:underline"
      >
        Details
      </Link>
    ),
  },
];

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tint,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof ClipboardList;
  tint: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight sm:text-[28px]">{value}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{detail}</p>
        </div>
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tint}`}>
          <Icon aria-hidden="true" className="size-5" />
        </span>
      </CardContent>
    </Card>
  );
}

function CustomerDashboard() {
  const loadSummary = useCallback(() => fetchCustomerDashboardSummary(), []);
  const { data, loading, error, reload } = useAsyncResource(loadSummary);
  const totals = data?.totals;

  const metrics = totals
    ? [
        { label: "Total requests", value: totals.totalRequests.toLocaleString(), detail: "All collection requests", icon: ClipboardList, tint: "bg-blue-50 text-blue-800" },
        { label: "Pending requests", value: totals.pendingRequests.toLocaleString(), detail: "Awaiting review or approval", icon: Clock3, tint: "bg-amber-50 text-amber-800" },
        { label: "Scheduled pickups", value: totals.scheduledPickups.toLocaleString(), detail: "Upcoming assigned collections", icon: Truck, tint: "bg-cyan-50 text-cyan-800" },
        { label: "Completed collections", value: totals.completedCollections.toLocaleString(), detail: "Collections completed", icon: CheckCircle2, tint: "bg-green-50 text-green-800" },
        { label: "Waste collected", value: `${totals.totalWasteCollectedKg.toLocaleString()} kg`, detail: "Completed collection weight", icon: PackageCheck, tint: "bg-teal-50 text-teal-800" },
        { label: "Amount paid", value: formatBdt(totals.totalAmountPaid), detail: "Confirmed payments", icon: Coins, tint: "bg-violet-50 text-violet-800" },
      ]
    : [];

  return (
    <DashboardShell title="My dashboard" description="Your collection activity and account overview">
      <CustomerPageHeading
        title="Your collection overview"
        description="Track your pickups, review collection estimates, and see your recycling impact."
        action={
          <ButtonLink href="/dashboard/request-pickup">
            <PackagePlus aria-hidden="true" />
            Request a pickup
          </ButtonLink>
        }
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Card key={index}>
              <CardContent className="grid gap-4 p-5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-36" />
                <Skeleton className="h-3 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : error ? (
        <CustomerError message={error} onRetry={reload} />
      ) : data ? (
        <>
          <section aria-label="Your collection summary" className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
          </section>

          <Card className="overflow-hidden">
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Recent requests</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your latest pickup activity.
                </p>
              </div>
              <ButtonLink href="/dashboard/requests" variant="ghost" size="sm">
                View all
                <ArrowUpRight aria-hidden="true" />
              </ButtonLink>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              {data.recentRequests.length ? (
                <DataTable
                  columns={requestColumns}
                  rows={data.recentRequests}
                  getRowId={(request) => request.id}
                  label="Recent collection requests"
                />
              ) : (
                <div className="px-5 pb-6">
                  <CustomerEmpty
                    title="No collection requests yet"
                    description="Choose the waste categories you want collected and schedule your first pickup."
                    action={
                      <ButtonLink href="/dashboard/request-pickup">
                        <PackagePlus aria-hidden="true" />
                        Start a request
                      </ButtonLink>
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </DashboardShell>
  );
}

export { CustomerDashboard };
