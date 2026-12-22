"use client";

import { Pencil, Plus, Search, ToggleLeft, ToggleRight } from "lucide-react";
import { useCallback, useState, type FormEvent } from "react";
import {
  AdminEmptyState,
  AdminError,
  AdminPageHeading,
  AdminStatus,
  useAdminResource,
} from "./admin-shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, type TableColumn } from "@/components/ui/data-table";
import { FormField, Input } from "@/components/ui/input";
import { ConfirmationDialog, Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  fetchAdminAreas,
  saveArea,
  type AdminArea,
} from "@/services/admin-api";

function AreaManagement() {
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminArea | null>(null);
  const [pendingArea, setPendingArea] = useState<AdminArea | null>(null);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAreas = useCallback(
    () => fetchAdminAreas({ page, q: search }),
    [page, search],
  );
  const { data, loading, error, reload } = useAdminResource(loadAreas);

  function showEditor(area?: AdminArea) {
    setEditing(area ?? null);
    setActionError("");
    setModalOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setActionError("");
    const formData = new FormData(event.currentTarget);
    const postalCodes = String(formData.get("postalCodes") ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    try {
      await saveArea(
        {
          name: String(formData.get("name") ?? "").trim(),
          slug: String(formData.get("slug") ?? "").trim(),
          description: String(formData.get("description") ?? "").trim(),
          city: String(formData.get("city") ?? "").trim(),
          district: String(formData.get("district") ?? "").trim(),
          postalCodes,
          isActive: editing?.isActive ?? true,
        },
        editing?.id,
      );
      setModalOpen(false);
      setNotice(editing ? "Collection area updated." : "Collection area created.");
      reload();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not save this area.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleArea() {
    if (!pendingArea) return;
    setToggling(true);
    setActionError("");
    try {
      const { id, ...area } = pendingArea;
      await saveArea({ ...area, isActive: !area.isActive }, id);
      setNotice(pendingArea.isActive ? "Collection area deactivated." : "Collection area activated.");
      setPendingArea(null);
      reload();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not update this area.");
    } finally {
      setToggling(false);
    }
  }

  const columns: TableColumn<AdminArea>[] = [
    {
      id: "area",
      header: "Area",
      cell: (area) => (
        <div className="min-w-[170px]">
          <p className="font-semibold">{area.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">{area.slug}</p>
        </div>
      ),
    },
    {
      id: "location",
      header: "Location",
      cell: (area) => (
        <span className="whitespace-nowrap">{area.city}, {area.district}</span>
      ),
    },
    {
      id: "postalCodes",
      header: "Postal codes",
      cell: (area) => (
        <span className="text-muted-foreground">
          {area.postalCodes.length ? area.postalCodes.join(", ") : "All"}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (area) => <AdminStatus value={area.isActive ? "ACTIVE" : "INACTIVE"} />,
    },
    {
      id: "actions",
      header: "Actions",
      className: "text-right",
      cell: (area) => (
        <div className="flex justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${area.name}`}
            onClick={() => showEditor(area)}
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${area.isActive ? "Deactivate" : "Activate"} ${area.name}`}
            onClick={() => setPendingArea(area)}
          >
            {area.isActive ? (
              <ToggleRight aria-hidden="true" className="text-primary" />
            ) : (
              <ToggleLeft aria-hidden="true" />
            )}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeading
        title="Collection areas"
        description="Define the service locations customers can select. Deactivate areas instead of removing records referenced by requests."
        action={
          <Button type="button" onClick={() => showEditor()}>
            <Plus aria-hidden="true" />
            New area
          </Button>
        }
      />
      {notice ? (
        <p role="status" className="mb-4 rounded-xl bg-secondary px-4 py-3 text-sm text-primary">
          {notice}
        </p>
      ) : null}
      {actionError && !modalOpen ? (
        <div className="mb-4">
          <AdminError message={actionError} onRetry={() => setActionError("")} />
        </div>
      ) : null}
      <Card className="mb-4 p-4 sm:p-5">
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(searchText.trim());
          }}
        >
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search collection areas</span>
            <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search area, city, or district"
              className="pl-9"
            />
          </label>
          <Button type="submit" variant="outline">Search</Button>
        </form>
      </Card>

      {loading ? (
        <TableSkeleton rows={5} columns={5} />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : data?.data.length ? (
        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            rows={data.data}
            getRowId={(area) => area.id}
            label="Collection areas"
          />
          <Pagination
            page={data.meta.page}
            pageCount={data.meta.totalPages}
            onPageChange={setPage}
          />
        </Card>
      ) : (
        <AdminEmptyState
          title={search ? "No matching areas" : "No collection areas yet"}
          description="Create an area to control where customers can request pickups."
        />
      )}

      <Modal
        open={modalOpen}
        onOpenChange={(open) => {
          if (!open && !saving) setModalOpen(false);
        }}
        title={editing ? "Edit collection area" : "Create collection area"}
        description="Postal codes are optional. If none are provided, the area applies to the whole district."
      >
        <form
          key={editing?.id ?? "new-area"}
          className="grid gap-4"
          onSubmit={handleSave}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Area name" name="name" defaultValue={editing?.name ?? ""} required minLength={2} maxLength={100} />
            <FormField
              label="URL slug"
              name="slug"
              defaultValue={editing?.slug ?? ""}
              required
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              maxLength={120}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="City" name="city" defaultValue={editing?.city ?? ""} required minLength={2} maxLength={100} />
            <FormField label="District" name="district" defaultValue={editing?.district ?? ""} required minLength={2} maxLength={100} />
          </div>
          <FormField
            label="Postal codes"
            name="postalCodes"
            defaultValue={editing?.postalCodes.join(", ") ?? ""}
            placeholder="1230, 1231"
            hint="Comma-separated, 3 to 10 digits each."
          />
          <label className="grid gap-2 text-sm font-medium">
            Description (optional)
            <textarea
              name="description"
              defaultValue={editing?.description ?? ""}
              maxLength={500}
              rows={3}
              className="w-full resize-y rounded-xl border border-input bg-card px-3.5 py-3 text-sm outline-none focus-visible:border-emerald focus-visible:ring-4 focus-visible:ring-emerald/15"
            />
          </label>
          {actionError ? (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
              {actionError}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create area"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(pendingArea)}
        onOpenChange={(open) => {
          if (!open && !toggling) setPendingArea(null);
        }}
        title={pendingArea?.isActive ? "Deactivate area?" : "Activate area?"}
        description={
          pendingArea?.isActive
            ? "Customers will no longer be able to choose this area for new requests."
            : "Customers will be able to choose this area again."
        }
        confirmLabel={toggling ? "Updating…" : pendingArea?.isActive ? "Deactivate" : "Activate"}
        destructive={Boolean(pendingArea?.isActive)}
        onConfirm={() => void toggleArea()}
      />
    </div>
  );
}

export { AreaManagement };
