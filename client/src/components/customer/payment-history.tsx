"use client";

import { ArrowDownUp, ReceiptText, Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, type TableColumn } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  fetchCustomerPayments,
  type CustomerPayment,
} from "@/services/customer-api";
import {
  CustomerEmpty,
  CustomerError,
  CustomerPageHeading,
  CustomerStatus,
  formatBdt,
  formatDate,
} from "./customer-shared";

function PaymentHistory() {
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [sortBy, setSortBy] = useState<"createdAt" | "amount" | "status">("createdAt");
  const [order, setOrder] = useState<"asc" | "desc">("desc");

  const loadPayments = useCallback(
    () =>
      fetchCustomerPayments({
        page,
        limit: 20,
        q: search,
        status: status
          ? (status as CustomerPayment["status"])
          : undefined,
        method: method
          ? (method as NonNullable<CustomerPayment["method"]>)
          : undefined,
      }),
    [method, page, search, status],
  );
  const { data, loading, error, reload } = useAsyncResource(loadPayments);

  const columns: TableColumn<CustomerPayment>[] = [
    {
      id: "transaction",
      header: "Transaction ID",
      cell: (payment) => (
        <span className="block max-w-[220px] truncate font-mono text-xs">
          {payment.gatewayReference ?? payment.id}
        </span>
      ),
    },
    {
      id: "request",
      header: "Reference",
      cell: (payment) =>
        payment.requestId ? (
          <Link
            href={`/dashboard/requests/${encodeURIComponent(payment.requestId)}`}
            className="font-semibold text-primary hover:underline"
          >
            View request
          </Link>
        ) : (
          <span className="font-medium text-foreground">
            Premium subscription
          </span>
        ),
    },
    {
      id: "amount",
      header: "Amount",
      cell: (payment) => {
        const formatted =
          payment.currency && payment.currency.toUpperCase() !== "BDT"
            ? new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: payment.currency.toUpperCase(),
              }).format(payment.amount)
            : formatBdt(payment.amount);
        return (
          <span className="whitespace-nowrap font-semibold">{formatted}</span>
        );
      },
    },
    {
      id: "method",
      header: "Method",
      cell: (payment) => payment.method?.replaceAll("_", " ") ?? "—",
    },
    {
      id: "date",
      header: "Date",
      cell: (payment) => (
        <span className="whitespace-nowrap text-muted-foreground">
          {formatDate(payment.createdAt)}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (payment) => <CustomerStatus value={payment.status} />,
    },
  ];

  return (
    <div>
      <CustomerPageHeading
        title="Payment history"
        description="Review invoices and payment records linked to your collection requests."
      />
      <Card className="mb-4 p-4 sm:p-5">
        <form
          className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(searchText.trim());
          }}
        >
          <label className="relative min-w-0">
            <span className="sr-only">Search transaction ID</span>
            <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search transaction ID"
              className="pl-9"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Payment status
            <select
              value={status}
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value);
              }}
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
            >
              <option value="">All statuses</option>
              {["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED", "CANCELLED"].map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Payment method
            <select
              value={method}
              onChange={(event) => {
                setPage(1);
                setMethod(event.target.value);
              }}
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
            >
              <option value="">All methods</option>
              {["CASH", "CARD", "SSL_COMMERZ", "STRIPE"].map((item) => (
                <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
              ))}
            </select>
          </label>
          <Button type="submit" variant="outline" className="self-end">
            <ArrowDownUp aria-hidden="true" />
            Search
          </Button>
        </form>
      </Card>
      {loading ? (
        <TableSkeleton rows={5} columns={6} />
      ) : error ? (
        <CustomerError message={error} onRetry={reload} />
      ) : data?.data.length ? (
        <Card className="overflow-hidden">
          <DataTable columns={columns} rows={data.data} getRowId={(payment) => payment.id} label="Your payment history" />
          <Pagination page={data.meta.page} pageCount={data.meta.totalPages} onPageChange={setPage} />
        </Card>
      ) : (
        <CustomerEmpty
          title={search || status || method ? "No matching payments" : "No payment records yet"}
          description={search || status || method ? "Try changing the search or filters." : "Invoices and confirmed payments for your collection requests will appear here."}
          action={
            <Link href="/dashboard/requests" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
              <ReceiptText aria-hidden="true" className="size-4" />
              View collection requests
            </Link>
          }
        />
      )}
    </div>
  );
}

export { PaymentHistory };
