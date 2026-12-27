"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable, type TableColumn } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  AdminEmptyState,
  AdminError,
  AdminStatus,
  formatDate,
} from "@/components/admin/admin-shared";
import {
  fetchOperatorRequests,
  saveOperatorActualWeights,
  updateOperatorRequestStatus,
  type OperatorRequest,
} from "@/services/operator-api";

const filters = ["", "SCHEDULED", "ASSIGNED", "ACCEPTED", "IN_PROGRESS", "COMPLETED"] as const;

function requestedLines(request: OperatorRequest) {
  return request.items?.length
    ? request.items
    : [{
        categoryId: request.categoryId,
        categorySnapshot: request.categorySnapshot,
        quantityKg: request.quantity,
      }];
}

function OperatorDashboard() {
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<(typeof filters)[number]>("");
  const [selected, setSelected] = useState<OperatorRequest | null>(null);
  const [actualDraft, setActualDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRequests = useCallback(
    () => fetchOperatorRequests({ page, q: search, status: status || undefined }),
    [page, search, status],
  );
  const { data, loading, error, reload } = useAsyncResource(loadRequests);

  useEffect(() => {
    if (!selected) {
      setActualDraft({});
      return;
    }
    setActualDraft(Object.fromEntries(
      requestedLines(selected).map((item) => [
        item.categoryId,
        String(selected.actualItems?.find((actual) => actual.categoryId === item.categoryId)?.quantityKg ?? ""),
      ]),
    ));
  }, [selected]);

  const lines = useMemo(() => selected ? requestedLines(selected) : [], [selected]);
  const allWeightsEntered = lines.length > 0 && lines.every((item) => {
    const value = actualDraft[item.categoryId];
    return value !== undefined && value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100_000;
  });
  const actualWeightsSaved = Boolean(selected?.actualItems?.length) && lines.every((item) => {
    const saved = selected?.actualItems?.find((actual) => actual.categoryId === item.categoryId);
    return saved && actualDraft[item.categoryId] !== undefined && Number(actualDraft[item.categoryId]) === saved.quantityKg;
  });

  async function changeStatus(next: "ACCEPTED" | "IN_PROGRESS" | "COMPLETED") {
    if (!selected) return;
    setSaving(true);
    setActionError("");
    try {
      const updated = await updateOperatorRequestStatus(selected.id, next);
      setSelected(updated);
      setNotice(`${updated.requestNumber} is now ${updated.status.replaceAll("_", " ").toLowerCase()}.`);
      reload();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not update this request.");
    } finally {
      setSaving(false);
    }
  }

  async function saveActualWeights() {
    if (!selected || !allWeightsEntered) return;
    setSaving(true);
    setActionError("");
    try {
      const updated = await saveOperatorActualWeights(
        selected.id,
        lines.map((item) => ({ categoryId: item.categoryId, quantityKg: Number(actualDraft[item.categoryId]) })),
      );
      setSelected(updated);
      setNotice(`Actual collected weights saved for ${updated.requestNumber}.`);
      reload();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not save actual collected weights.");
    } finally {
      setSaving(false);
    }
  }

  const columns: TableColumn<OperatorRequest>[] = [
    {
      id: "request",
      header: "Request",
      cell: (request) => <div><p className="font-semibold">{request.requestNumber}</p><p className="mt-1 text-xs text-muted-foreground">{request.items?.map((item) => item.categorySnapshot.name).join(", ") || request.categorySnapshot.name}</p></div>,
    },
    { id: "customer", header: "Customer", cell: (request) => request.customerName },
    { id: "pickup", header: "Pickup", cell: (request) => <span className="whitespace-nowrap">{formatDate(request.requestedPickupAt)}</span> },
    { id: "status", header: "Status", cell: (request) => <AdminStatus value={request.status} /> },
    { id: "action", header: "", className: "text-right", cell: (request) => <Button type="button" size="sm" variant="outline" onClick={() => { setActionError(""); setSelected(request); }}>Open</Button> },
  ];

  return (
    <div>
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">EcoCollect operations</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Assigned collections</h1>
        <p className="mt-2 text-sm text-muted-foreground">Review your pickups, update progress, and record actual collected weights.</p>
      </div>
      {notice ? <p role="status" className="mb-4 rounded-xl bg-secondary px-4 py-3 text-sm text-primary">{notice}</p> : null}
      <Card className="mb-4 p-4">
        <form className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px_auto]" onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchText.trim()); }}>
          <Input aria-label="Search assigned requests" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Request, customer or address" />
          <select aria-label="Filter by status" value={status} onChange={(event) => { setPage(1); setStatus(event.target.value as (typeof filters)[number]); }} className="h-11 rounded-xl border border-input bg-card px-3 text-sm">
            <option value="">All assigned requests</option>
            {filters.slice(1).map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
          </select>
          <Button type="submit" variant="outline">Search</Button>
        </form>
      </Card>
      {loading ? <TableSkeleton rows={5} columns={5} /> : error ? <AdminError message={error} onRetry={reload} /> : data?.data.length ? (
        <Card className="overflow-hidden">
          <DataTable columns={columns} rows={data.data} getRowId={(request) => request.id} label="Assigned collection requests" />
          <Pagination page={data.meta.page} pageCount={data.meta.totalPages} onPageChange={setPage} />
        </Card>
      ) : <AdminEmptyState title={search || status ? "No matching requests" : "No requests assigned yet"} description={search || status ? "Change the search or status filter to see other assigned requests." : "Requests assigned to you will appear here."} />}

      <Modal open={Boolean(selected)} onOpenChange={(open) => { if (!open && !saving) setSelected(null); }} title={selected?.requestNumber ?? "Collection request"} description="Customer and pickup information for this assigned request.">
        {selected ? <div className="grid gap-4">
          <div className="grid gap-2 rounded-xl bg-muted/50 p-4 text-sm sm:grid-cols-2">
            <p><span className="font-medium">Customer:</span> {selected.customerName}</p>
            <p><span className="font-medium">Pickup:</span> {formatDate(selected.requestedPickupAt)}{selected.timeSlot ? ` · ${selected.timeSlot}` : ""}</p>
            <p className="sm:col-span-2"><span className="font-medium">Address:</span> {selected.address}</p>
            {selected.notes ? <p className="sm:col-span-2"><span className="font-medium">Instructions:</span> {selected.notes}</p> : null}
          </div>
          <div className="grid gap-2">
            {lines.map((item) => <div key={item.categoryId} className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3 text-sm"><span>{item.categorySnapshot.name} · estimated {item.quantityKg.toLocaleString()} kg</span>{selected.actualItems?.find((actual) => actual.categoryId === item.categoryId) ? <span className="font-medium text-primary">Actual {selected.actualItems.find((actual) => actual.categoryId === item.categoryId)?.quantityKg.toLocaleString()} kg</span> : null}</div>)}
          </div>
          {selected.status === "IN_PROGRESS" ? <div className="grid gap-3 rounded-xl border border-border p-4">
            <div><h2 className="font-semibold">Actual collected weights</h2><p className="mt-1 text-xs text-muted-foreground">Enter the measured weight for each category. These values are stored separately from the customer estimate.</p></div>
            {lines.map((item) => <label key={item.categoryId} className="grid gap-1.5 text-sm font-medium">{item.categorySnapshot.name} (kg)<Input type="number" min="0" max="100000" step="0.01" inputMode="decimal" value={actualDraft[item.categoryId] ?? ""} onChange={(event) => setActualDraft((current) => ({ ...current, [item.categoryId]: event.target.value }))} /></label>)}
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={saving || !allWeightsEntered} onClick={() => void saveActualWeights()}>{saving ? "Saving…" : "Save actual weights"}</Button><Button type="button" disabled={saving || !actualWeightsSaved} onClick={() => void changeStatus("COMPLETED")}>{saving ? "Updating…" : "Complete collection"}</Button></div>
            {!actualWeightsSaved ? <p className="text-xs text-muted-foreground">Save the current measured weights before completing the collection.</p> : null}
          </div> : null}
          {selected.status === "SCHEDULED" || selected.status === "ASSIGNED" ? <Button type="button" disabled={saving} onClick={() => void changeStatus("ACCEPTED")}>{saving ? "Updating…" : "Accept assignment"}</Button> : null}
          {selected.status === "ACCEPTED" ? <Button type="button" disabled={saving} onClick={() => void changeStatus("IN_PROGRESS")}>{saving ? "Updating…" : "Start collection"}</Button> : null}
          {actionError ? <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-800">{actionError}</p> : null}
        </div> : null}
      </Modal>
    </div>
  );
}

export { OperatorDashboard };
