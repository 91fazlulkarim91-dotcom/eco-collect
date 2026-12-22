"use client";

import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Coins,
  Leaf,
  MapPin,
  PackageCheck,
  Users,
} from "lucide-react";
import { useCallback, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type TableColumn } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AdminEmptyState,
  AdminError,
  AdminPageHeading,
  AdminStatus,
  formatBdt,
  formatDate,
  useAdminResource,
} from "./admin-shared";
import {
  fetchAdminDashboardSummary,
  type AdminDashboardSummary,
} from "@/services/admin-api";

const chartColors = ["#166534", "#10b981", "#0f766e", "#84cc16", "#64748b", "#f59e0b", "#ef4444"];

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
  icon: typeof Users;
  tint: string;
}) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight sm:text-[28px]">
            {value}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {detail}
          </p>
        </div>
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tint}`}>
          <Icon aria-hidden="true" className="size-5" />
        </span>
      </CardContent>
    </Card>
  );
}

function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function ChartLoading() {
  return <Skeleton className="h-[260px] w-full rounded-xl" />;
}

function DashboardCharts({
  data,
}: {
  data: AdminDashboardSummary;
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <ChartCard
        title="Collection requests"
        description="New requests created over the last 12 months."
      >
        {data.monthlyRequests.some((month) => month.requests > 0) ? (
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.monthlyRequests} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip />
                <Line type="monotone" dataKey="requests" name="Requests" stroke="#166534" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <AdminEmptyState title="No request activity yet" description="Monthly collection activity will appear here when requests are created." />
        )}
      </ChartCard>

      <ChartCard
        title="Monthly revenue"
        description="Confirmed payments, in Bangladeshi taka."
      >
        {data.monthlyRevenue.some((month) => month.revenueBdt > 0) ? (
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlyRevenue} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.24} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis tickFormatter={(value: number) => `৳${value >= 1000 ? `${Math.round(value / 1000)}k` : value}`} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip formatter={(value) => formatBdt(Number(value))} />
                <Area type="monotone" dataKey="revenueBdt" name="Revenue" stroke="#10b981" strokeWidth={2.5} fill="url(#revenueFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <AdminEmptyState title="No paid invoices yet" description="Monthly revenue is based on payment records confirmed as paid." />
        )}
      </ChartCard>

      <ChartCard
        title="Category distribution"
        description="Completed request volume by historical category."
      >
        {data.categoryDistribution.length ? (
          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryDistribution} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="category" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="requests" name="Completed requests" fill="#166534" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <AdminEmptyState title="No completed collections" description="Category distribution will be available after the first completed collection." />
        )}
      </ChartCard>

      <ChartCard
        title="Request status"
        description="Current collection request pipeline."
      >
        {data.requestStatusDistribution.some((status) => status.count > 0) ? (
          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.requestStatusDistribution.filter((item) => item.count > 0)}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={64}
                  outerRadius={100}
                  paddingAngle={3}
                >
                  {data.requestStatusDistribution
                    .filter((item) => item.count > 0)
                    .map((item, index) => (
                      <Cell key={item.status} fill={chartColors[index % chartColors.length]} />
                    ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <AdminEmptyState title="No requests yet" description="Request statuses will appear here as the platform is used." />
        )}
      </ChartCard>

      <ChartCard
        title="Recycling statistics"
        description={`Recorded recycling impact • ${data.recyclingStats.records} records`}
      >
        {data.monthlyRecycling.some((month) => month.recycledKg > 0) ? (
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlyRecycling} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip formatter={(value) => `${Number(value).toLocaleString()} kg`} />
                <Area type="monotone" dataKey="recycledKg" name="Recycled waste (kg)" stroke="#0f766e" strokeWidth={2.5} fill="#ccfbf1" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <AdminEmptyState title="No recycling records yet" description="Recycled waste and avoided emissions will appear as completed requests are processed." />
        )}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
          <div>
            <p className="text-xs text-muted-foreground">CO₂ saved</p>
            <p className="mt-1 text-lg font-semibold">{data.recyclingStats.co2SavedKg.toLocaleString()} kg</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Records logged</p>
            <p className="mt-1 text-lg font-semibold">{data.recyclingStats.records.toLocaleString()}</p>
          </div>
        </div>
      </ChartCard>
    </div>
  );
}

function AdminDashboard() {
  const loadSummary = useCallback(() => fetchAdminDashboardSummary(), []);
  const { data, loading, error, reload } = useAdminResource(loadSummary);

  const metrics = data
    ? [
        { label: "Total customers", value: data.totals.customers.toLocaleString(), detail: "Registered customer accounts", icon: Users, tint: "bg-emerald-50 text-emerald-800" },
        { label: "Total operators", value: data.totals.operators.toLocaleString(), detail: "Operator accounts", icon: MapPin, tint: "bg-lime-50 text-lime-800" },
        { label: "Collection requests", value: data.totals.collectionRequests.toLocaleString(), detail: `${data.totals.pendingRequests} awaiting review`, icon: ClipboardList, tint: "bg-blue-50 text-blue-800" },
        { label: "Pending requests", value: data.totals.pendingRequests.toLocaleString(), detail: "Awaiting admin action", icon: ClipboardList, tint: "bg-amber-50 text-amber-800" },
        { label: "Scheduled pickups", value: data.totals.scheduledPickups.toLocaleString(), detail: "Assigned and accepted, upcoming", icon: MapPin, tint: "bg-cyan-50 text-cyan-800" },
        { label: "Completed requests", value: data.totals.completedRequests.toLocaleString(), detail: "Collection work completed", icon: CheckCircle2, tint: "bg-green-50 text-green-800" },
        { label: "Waste collected", value: `${data.totals.wasteCollectedKg.toLocaleString()} kg`, detail: "Completed requests measured in kg", icon: PackageCheck, tint: "bg-teal-50 text-teal-800" },
        { label: "Recycled waste", value: `${data.totals.recycledWasteKg.toLocaleString()} kg`, detail: "Recorded recycling weight", icon: Leaf, tint: "bg-emerald-50 text-emerald-800" },
        { label: "Total revenue", value: formatBdt(data.totals.revenueBdt), detail: "Paid invoices only", icon: Coins, tint: "bg-violet-50 text-violet-800" },
      ]
    : [];

  const recentRequestColumns: TableColumn<
    AdminDashboardSummary["recentRequests"][number]
  >[] = [
    {
      id: "request",
      header: "Request",
      cell: (request) => (
        <div>
          <p className="font-semibold">{request.requestNumber}</p>
          <p className="mt-1 text-xs text-muted-foreground">{request.categorySnapshot.name}</p>
        </div>
      ),
    },
    { id: "customer", header: "Customer", cell: (request) => request.customerName },
    { id: "pickup", header: "Pickup date", cell: (request) => formatDate(request.requestedPickupAt) },
    { id: "status", header: "Status", cell: (request) => <AdminStatus value={request.status} /> },
  ];

  return (
    <DashboardShell
      title="Admin overview"
      description="Live operational metrics from EcoCollect records"
    >
      <AdminPageHeading
        title="Good day, Administrator"
        description="A clear view of collections, service health, and environmental impact."
        action={
          <ButtonLink href="/admin/requests" variant="outline">
            Review requests
            <ArrowUpRight aria-hidden="true" />
          </ButtonLink>
        }
      />
      {loading ? (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 9 }, (_, index) => (
              <Card key={index}><CardContent className="grid gap-4 p-5"><Skeleton className="h-4 w-28" /><Skeleton className="h-8 w-36" /><Skeleton className="h-3 w-24" /></CardContent></Card>
            ))}
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            {Array.from({ length: 5 }, (_, index) => <ChartLoading key={index} />)}
          </div>
        </>
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : data ? (
        <>
          <section aria-label="Platform summary metrics" className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {metrics.map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </section>

          <DashboardCharts data={data} />

          <Card className="mt-5 overflow-hidden">
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Recent requests</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">Latest collection activity across the platform.</p>
              </div>
              <ButtonLink href="/admin/requests" variant="ghost" size="sm">
                View all
                <ArrowUpRight aria-hidden="true" />
              </ButtonLink>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              {data.recentRequests.length ? (
                <DataTable
                  columns={recentRequestColumns}
                  rows={data.recentRequests}
                  getRowId={(request) => request.id}
                  label="Recent collection requests"
                />
              ) : (
                <div className="px-5 pb-6">
                  <AdminEmptyState title="No requests yet" description="New customer requests will be listed here." />
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </DashboardShell>
  );
}

export { AdminDashboard };
