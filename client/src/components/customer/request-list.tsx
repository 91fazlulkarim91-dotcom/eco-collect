"use client";

import { ArrowDownUp, Search, XCircle } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, type TableColumn } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { ConfirmationDialog } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  cancelCustomerRequest,
  fetchCustomerRequests,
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

const cancelableStatuses = new Set(["REQUESTED", "APPROVED", "SCHEDULED", "PENDING"]);

function RequestList() {
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState<
    "createdAt" | "requestedPickupAt" | "requestNumber" | "status" | "totalPrice"
  >("createdAt");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [requestToCancel, setRequestToCancel] = useState<CustomerRequest | null>(null);
  const [canceling, setCanceling] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRequests = useCallback(
    () =>
      fetchCustomerRequests({
        page,
        limit: 10,
        q: search,
        status: status
          ? (status as CustomerRequest["status"])
          : undefined,
        sortBy,
        order,
        from: fromDate ? new Date(`${fromDate}T00:00:00.000Z`).toISOString() : undefined,
        to: toDate ? new Date(`${toDate}T23:59:59.999Z`).toISOString() : undefined,
      }),
    [fromDate, order, page, search, sortBy, status, toDate],
  );
  const { data, loading, error, reload } = useAsyncResource(loadRequests);

  async function cancelRequest() {
    if (!requestToCancel) return;
    setCanceling(true);
    setActionError("");
    try {
      await cancelCustomerRequest(requestToCancel.id);
      setNotice(`${requestToCancel.requestNumber} was cancelled successfully.`);
      setRequestToCancel(null);
      reload();
    } catch (cause) {
      setRequestToCancel(null);
      setActionError(cause instanceof Error ? cause.message : "Could not cancel this request.");
    } finally {
      setCanceling(false);
    }
  }

  const columns: TableColumn<CustomerRequest>[] = [
    {
      id: "request",
      header: "Request",
      cell: (request) => (
        <div className="min-w-[170px]">
          <Link
            href={`/dashboard/requests/${encodeURIComponent(request.id)}`}
            className="font-semibold text-primary hover:underline"
          >
            {request.requestNumber}
          </Link>
          <p className="mt-1 max-w-[220px] truncate text-xs text-muted-foreground">
            {request.items?.map((item) => item.categorySnapshot.name).join(", ") ??
              request.categorySnapshot.name}
          </p>
        </div>
      ),
    },
    {
      id: "pickup",
      header: "Preferred pickup",
      cell: (request) => (
        <span className="whitespace-nowrap text-muted-foreground">
          {formatDate(request.requestedPickupAt)}
        </span>
      ),
    },
    {
      id: "weight",
      header: "Estimated weight",
      cell: (request) => `${request.quantity.toLocaleString()} kg`,
    },
    {
      id: "estimate",
      header: "Estimate",
      cell: (request) => formatBdt(request.totalPrice),
    },
    {
      id: "payment",
      header: "Payment",
      cell: (request) =>
        request.paymentStatus ? (
          <CustomerStatus value={request.paymentStatus} />
        ) : (
          <span className="text-xs text-muted-foreground">No invoice</span>
        ),
    },
    {
      id: "status",
      header: "Status",
      cell: (request) => <CustomerStatus value={request.status} />,
    },
    {
      id: "actions",
      header: "",
      className: "text-right",
      cell: (request) => (
        <div className="flex justify-end gap-3">
          <Link
            href={`/dashboard/requests/${encodeURIComponent(request.id)}`}
            className="whitespace-nowrap text-sm font-semibold text-primary hover:underline"
          >
            Details
          </Link>
          {cancelableStatuses.has(request.status) ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={() => setRequestToCancel(request)}
            >
              <XCircle aria-hidden="true" />
              Cancel
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div>
      <CustomerPageHeading
        title="My collection requests"
        description="Search, filter and sort your pickup requests. You can cancel a requested, approved, or scheduled collection before it begins."
      />
      {notice ? (
        <p role="status" className="mb-4 rounded-xl bg-secondary px-4 py-3 text-sm text-primary">
          {notice}
        </p>
      ) : null}
      {actionError ? (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {actionError}
        </p>
      ) : null}
      <Card className="mb-4 p-4 sm:p-5">
        <form
          className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_180px_180px_180px_180px_140px_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(searchText.trim());
          }}
        >
          <label className="relative min-w-0">
            <span className="sr-only">Search request number or category</span>
            <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Request number or category"
              className="pl-9"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Created from
            <Input type="date" value={fromDate} max={toDate || undefined} onChange={(event) => setFromDate(event.target.value)} />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Created through
            <Input type="date" value={toDate} min={fromDate || undefined} onChange={(event) => setToDate(event.target.value)} />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Status
            <select
              value={status}
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value);
              }}
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
            >
              <option value="">All statuses</option>
              {[
                "REQUESTED",
                "APPROVED",
                "SCHEDULED",
                "IN_PROGRESS",
                "COMPLETED",
                "CANCELLED",
                "REJECTED",
              ].map((item) => (
                <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Sort by
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as typeof sortBy)}
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
            >
              <option value="createdAt">Date created</option>
              <option value="requestedPickupAt">Pickup date</option>
              <option value="requestNumber">Request number</option>
              <option value="status">Status</option>
              <option value="totalPrice">Estimated fee</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Order
            <select
              value={order}
              onChange={(event) => setOrder(event.target.value as typeof order)}
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
            >
              <option value="desc">Newest first</option>
              <option value="asc">Oldest first</option>
            </select>
          </label>
          <Button type="submit" variant="outline" className="self-end">
            <ArrowDownUp aria-hidden="true" />
            Search
          </Button>
        </form>
      </Card>

      {loading ? (
        <TableSkeleton rows={5} columns={7} />
      ) : error ? (
        <CustomerError message={error} onRetry={reload} />
      ) : data?.data.length ? (
        <Card className="overflow-hidden">
          <DataTable columns={columns} rows={data.data} getRowId={(request) => request.id} label="Your collection requests" />
          <Pagination page={data.meta.page} pageCount={data.meta.totalPages} onPageChange={setPage} />
        </Card>
      ) : (
        <CustomerEmpty
          title={search || status || fromDate || toDate ? "No matching requests" : "No collection requests yet"}
          description={search || status || fromDate || toDate ? "Try changing the search, status, or date range." : "Create a pickup request to see its status and collection timeline here."}
        />
      )}

      <ConfirmationDialog
        open={Boolean(requestToCancel)}
        onOpenChange={(open) => {
          if (!open && !canceling) setRequestToCancel(null);
        }}
        title="Cancel this pickup request?"
        description={
          requestToCancel
            ? `${requestToCancel.requestNumber} will be cancelled and its unpaid invoice, if any, will be voided.`
            : ""
        }
        confirmLabel={canceling ? "Cancelling…" : "Cancel request"}
        destructive
        onConfirm={() => void cancelRequest()}
      />
    </div>
  );
}

export { RequestList };
