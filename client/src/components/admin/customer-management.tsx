"use client";

import { Search, ToggleLeft, ToggleRight } from "lucide-react";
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
  AdminEmptyState,
  AdminError,
  AdminPageHeading,
  AdminStatus,
  formatDate,
} from "./admin-shared";
import {
  fetchAdminCustomers,
  setCustomerActive,
  type AdminOperator,
} from "@/services/admin-api";

function CustomerManagement() {
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "true" | "false">("all");
  const [pendingCustomer, setPendingCustomer] = useState<AdminOperator | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  const loadCustomers = useCallback(
    () => fetchAdminCustomers({
      page,
      q: search,
      isActive: activeFilter === "all" ? undefined : activeFilter,
    }),
    [activeFilter, page, search],
  );
  const { data, loading, error, reload } = useAsyncResource(loadCustomers);

  async function toggleCustomer() {
    if (!pendingCustomer) return;
    setSaving(true);
    setErrorMessage("");
    try {
      await setCustomerActive(pendingCustomer.id, !pendingCustomer.isActive);
      setNotice(pendingCustomer.isActive
        ? "Customer access deactivated. Existing records were preserved."
        : "Customer access reactivated. They will need to sign in again.");
      setPendingCustomer(null);
      reload();
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Could not update this customer.");
    } finally {
      setSaving(false);
    }
  }

  const columns: TableColumn<AdminOperator>[] = [
    { id: "customer", header: "Customer", cell: (customer) => <div className="min-w-[180px]"><p className="font-semibold">{customer.name}</p><p className="mt-1 text-xs text-muted-foreground">{customer.email}</p></div> },
    { id: "createdAt", header: "Joined", cell: (customer) => <span className="whitespace-nowrap text-muted-foreground">{formatDate(customer.createdAt)}</span> },
    { id: "status", header: "Status", cell: (customer) => <AdminStatus value={customer.isActive ? "ACTIVE" : "INACTIVE"} /> },
    { id: "actions", header: "Access", className: "text-right", cell: (customer) => <Button type="button" variant="ghost" size="sm" onClick={() => { setErrorMessage(""); setPendingCustomer(customer); }}>{customer.isActive ? <ToggleRight aria-hidden="true" /> : <ToggleLeft aria-hidden="true" />}{customer.isActive ? "Deactivate" : "Reactivate"}</Button> },
  ];

  return <div>
    <AdminPageHeading title="Customers" description="Search customer accounts and control access while preserving their collection and payment history." />
    {notice ? <p role="status" className="mb-4 rounded-xl bg-secondary px-4 py-3 text-sm text-primary">{notice}</p> : null}
    {errorMessage ? <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{errorMessage}</p> : null}
    <Card className="mb-4 p-4 sm:p-5">
      <form className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_auto]" onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchText.trim()); }}>
        <label className="relative min-w-0"><span className="sr-only">Search customers</span><Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search name or email" className="pl-9" /></label>
        <label className="grid gap-1 text-xs font-medium text-muted-foreground">Account status<select value={activeFilter} onChange={(event) => { setPage(1); setActiveFilter(event.target.value as typeof activeFilter); }} className="h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground"><option value="all">All customers</option><option value="true">Active only</option><option value="false">Inactive only</option></select></label>
        <Button type="submit" variant="outline" className="self-end">Search</Button>
      </form>
    </Card>
    {loading ? <TableSkeleton rows={5} columns={3} /> : error ? <AdminError message={error} onRetry={reload} /> : data?.data.length ? <Card className="overflow-hidden"><DataTable columns={columns} rows={data.data} getRowId={(customer) => customer.id} label="Customer accounts" /><Pagination page={data.meta.page} pageCount={data.meta.totalPages} onPageChange={setPage} /></Card> : <AdminEmptyState title={search ? "No matching customers" : "No customers found"} description={search ? "Try another name or email." : "Customer accounts will appear here after registration."} />}
    <ConfirmationDialog open={Boolean(pendingCustomer)} onOpenChange={(open) => { if (!open && !saving) setPendingCustomer(null); }} title={pendingCustomer?.isActive ? "Deactivate customer?" : "Reactivate customer?"} description={pendingCustomer?.isActive ? "This customer will lose API access and active sessions. Their requests and payment history will remain available." : "This customer will regain API access and need to sign in again."} confirmLabel={saving ? "Updating…" : pendingCustomer?.isActive ? "Deactivate" : "Reactivate"} destructive={Boolean(pendingCustomer?.isActive)} onConfirm={() => void toggleCustomer()} />
  </div>;
}

export { CustomerManagement };
