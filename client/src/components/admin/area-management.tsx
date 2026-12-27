"use client";

import { Pencil, Plus, Search, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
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
import { SearchableSelect } from "@/components/ui/searchable-select";
import { ConfirmationDialog, Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  fetchAdminAreas,
  fetchAllAdminAreas,
  fetchAdminLocations,
  deleteArea,
  saveArea,
  type AdminArea,
  type AdminLocation,
} from "@/services/admin-api";

function AreaManagement() {
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [locations, setLocations] = useState<AdminLocation[]>([]);
  const [locationsError, setLocationsError] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  const [selectedLocationCode, setSelectedLocationCode] = useState("");
  const [configuredUpazilaStatuses, setConfiguredUpazilaStatuses] = useState<Map<string, boolean>>(new Map());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminArea | null>(null);
  const [pendingArea, setPendingArea] = useState<AdminArea | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminArea | null>(null);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAreas = useCallback(
    () => fetchAdminAreas({ page, q: search, divisionCode: divisionFilter, districtCode: districtFilter }),
    [page, search, divisionFilter, districtFilter],
  );
  const { data, loading, error, reload } = useAdminResource(loadAreas);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchAdminLocations(), fetchAllAdminAreas()])
      .then(([result, serviceAreas]) => {
        if (!cancelled) {
          setLocations(result);
          setConfiguredUpazilaStatuses(new Map(serviceAreas.flatMap((area) => area.upazilaCode ? [[area.upazilaCode, area.isActive] as const] : [])));
        }
      })
      .catch((cause) => { if (!cancelled) setLocationsError(cause instanceof Error ? cause.message : "Location reference data could not be loaded."); });
    return () => { cancelled = true; };
  }, []);

  const divisions = useMemo(() => [...new Map(locations.map((item) => [item.divisionCode, { code: item.divisionCode ?? "", name: item.divisionName ?? "" }])).values()].filter((item) => item.code), [locations]);
  const districts = useMemo(() => [...new Map(locations.filter((item) => !divisionFilter || item.divisionCode === divisionFilter).map((item) => [item.districtCode, { code: item.districtCode ?? "", name: item.districtName ?? "" }])).values()].filter((item) => item.code), [divisionFilter, locations]);
  const availableUpazilas = useMemo(() => {
    const query = locationSearch.trim().toLocaleLowerCase();
    return locations.filter((item) =>
      (!divisionFilter || item.divisionCode === divisionFilter) &&
      (!districtFilter || item.districtCode === districtFilter) &&
      (!query || `${item.upazilaName} ${item.upazilaNameBn} ${item.districtName} ${item.districtNameBn}`.toLocaleLowerCase().includes(query)),
    );
  }, [divisionFilter, districtFilter, locationSearch, locations]);
  const selectableUpazilas = availableUpazilas.filter((item) => !configuredUpazilaStatuses.has(item.upazilaCode ?? ""));

  async function refreshConfiguredStatuses() {
    try {
      const serviceAreas = await fetchAllAdminAreas();
      setConfiguredUpazilaStatuses(new Map(serviceAreas.flatMap((area) => area.upazilaCode ? [[area.upazilaCode, area.isActive] as const] : [])));
    } catch {
      // The service-area list remains the source of truth if this reference refresh fails.
    }
  }

  function showEditor(area?: AdminArea) {
    setEditing(area ?? null);
    setSelectedLocationCode("");
    setLocationSearch("");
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
    const selectedUpazila = locations.find((item) => item.upazilaCode === String(formData.get("upazilaCode") ?? selectedLocationCode));

    try {
      await saveArea(
        {
          name: selectedUpazila?.upazilaName ?? String(formData.get("name") ?? "").trim(),
          slug: selectedUpazila ? `upazila-${selectedUpazila.upazilaCode?.toLowerCase()}` : String(formData.get("slug") ?? "").trim(),
          description: String(formData.get("description") ?? "").trim(),
          city: selectedUpazila?.divisionName ?? String(formData.get("city") ?? "").trim(),
          district: selectedUpazila?.districtName ?? String(formData.get("district") ?? "").trim(),
          postalCodes,
          isActive: editing?.isActive ?? true,
          ...(selectedUpazila ? {
            upazilaCode: selectedUpazila.upazilaCode,
            division: selectedUpazila.divisionName,
            divisionCode: selectedUpazila.divisionCode,
            districtCode: selectedUpazila.districtCode,
            upazila: selectedUpazila.upazilaName,
            upazilaNameBn: selectedUpazila.upazilaNameBn,
          } : {}),
        },
        editing?.id,
      );
      setModalOpen(false);
      setNotice(editing ? "Collection area updated." : "Collection area created.");
      void refreshConfiguredStatuses();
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
      void refreshConfiguredStatuses();
      reload();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not update this area.");
    } finally {
      setToggling(false);
    }
  }

  async function removeArea() {
    if (!pendingDelete) return;
    setToggling(true);
    setActionError("");
    try {
      await deleteArea(pendingDelete.id);
      setNotice("Unused collection area deleted.");
      setPendingDelete(null);
      void refreshConfiguredStatuses();
      reload();
    } catch (cause) {
      setPendingDelete(null);
      setActionError(cause instanceof Error ? cause.message : "Could not delete this area.");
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
            aria-label={`Delete unused ${area.name}`}
            onClick={() => setPendingDelete(area)}
          >
            <Trash2 aria-hidden="true" className="text-destructive" />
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
          className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]"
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
          <select aria-label="Filter by division" value={divisionFilter} onChange={(event) => { setDivisionFilter(event.target.value); setDistrictFilter(""); setPage(1); }} className="h-11 rounded-xl border border-input bg-card px-3 text-sm">
            <option value="">All divisions</option>
            {divisions.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
          <select aria-label="Filter by district" value={districtFilter} onChange={(event) => { setDistrictFilter(event.target.value); setPage(1); }} className="h-11 rounded-xl border border-input bg-card px-3 text-sm" disabled={!divisionFilter}>
            <option value="">All districts</option>
            {districts.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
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
          {!editing ? (
            <div className="grid gap-3">
              <Input
                type="search"
                aria-label="Search Bangladesh Thana and Upazila locations"
                placeholder="Search English or Bengali location names"
                value={locationSearch}
                onChange={(event) => setLocationSearch(event.target.value)}
              />
              <SearchableSelect
                label="Bangladesh Thana / Upazila"
                value={selectedLocationCode}
                onChange={setSelectedLocationCode}
                placeholder="Search your Thana / Upazila..."
                options={selectableUpazilas.map((item) => ({
                  value: item.upazilaCode ?? item.code,
                  label: `${item.upazilaName} — ${item.districtName}`,
                  searchText: `${item.upazilaNameBn} ${item.districtNameBn} ${item.divisionName}`,
                }))}
              />
              <input type="hidden" name="upazilaCode" value={selectedLocationCode} />
              <span className="text-xs text-muted-foreground">Creating this record activates EcoCollect service availability for this location. Administrative locations remain separate.</span>
            </div>
          ) : null}
          {editing ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Area name" name="name" defaultValue={editing.name} required minLength={2} maxLength={100} />
                <FormField label="URL slug" name="slug" defaultValue={editing.slug} required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={120} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="City" name="city" defaultValue={editing.city} required minLength={2} maxLength={100} />
                <FormField label="District" name="district" defaultValue={editing.district} required minLength={2} maxLength={100} />
              </div>
            </>
          ) : null}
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

      <Card className="mt-5 p-4 sm:p-5">
        <details>
          <summary className="cursor-pointer font-semibold">Bangladesh location reference ({locations.length} Upazilas / Thanas)</summary>
          {locationsError ? <p role="alert" className="mt-3 text-sm text-destructive">{locationsError}</p> : null}
          <div className="mt-4 max-h-80 overflow-auto rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-muted text-xs uppercase text-muted-foreground"><tr><th className="p-3">Division</th><th className="p-3">District</th><th className="p-3">Upazila / Thana</th><th className="p-3">বাংলা</th><th className="p-3">Service status</th></tr></thead>
              <tbody>{availableUpazilas.map((item) => {
                const status = configuredUpazilaStatuses.get(item.upazilaCode ?? "");
                return <tr key={item.upazilaCode} className="border-t border-border"><td className="p-3">{item.divisionName}</td><td className="p-3">{item.districtName}</td><td className="p-3">{item.upazilaName}</td><td className="p-3">{item.upazilaNameBn}</td><td className="p-3">{status === undefined ? <span className="text-muted-foreground">Not offered</span> : <AdminStatus value={status ? "ACTIVE" : "INACTIVE"} />}</td></tr>;
              })}</tbody>
            </table>
          </div>
        </details>
      </Card>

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
      <ConfirmationDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open && !toggling) setPendingDelete(null);
        }}
        title="Delete unused area?"
        description={`${pendingDelete?.name ?? "This area"} will be permanently removed only if no collection request references it.`}
        confirmLabel={toggling ? "Deleting…" : "Delete area"}
        destructive
        onConfirm={() => void removeArea()}
      />
    </div>
  );
}

export { AreaManagement };
