"use client";

import { Pencil, Plus, Search, ToggleLeft, ToggleRight } from "lucide-react";
import { useCallback, useState, type FormEvent } from "react";
import { AdminEmptyState, AdminError, AdminPageHeading, AdminStatus, formatDate, useAdminResource } from "./admin-shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, type TableColumn } from "@/components/ui/data-table";
import { FormField, Input } from "@/components/ui/input";
import { Modal, ConfirmationDialog } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  createOperator,
  fetchAdminOperators,
  renameOperator,
  setOperatorActive,
  type AdminOperator,
} from "@/services/admin-api";

function OperatorManagement() {
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "true" | "false">("all");
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editing, setEditing] = useState<AdminOperator | null>(null);
  const [pendingOperator, setPendingOperator] = useState<AdminOperator | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOperators = useCallback(
    () =>
      fetchAdminOperators({
        page,
        q: search,
        isActive: activeFilter === "all" ? undefined : activeFilter,
      }),
    [activeFilter, page, search],
  );
  const { data, loading, error, reload } = useAdminResource(loadOperators);

  function openCreate() {
    setEditing(null);
    setActionError("");
    setModalMode("create");
  }

  function openEdit(operator: AdminOperator) {
    setEditing(operator);
    setActionError("");
    setModalMode("edit");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();

    try {
      if (modalMode === "create") {
        await createOperator({
          name,
          email: String(formData.get("email") ?? "").trim(),
          password: String(formData.get("password") ?? ""),
          phone: String(formData.get("phone") ?? "").trim(),
        });
        setNotice("Operator account created.");
      } else if (editing) {
        await renameOperator(editing.id, name);
        setNotice("Operator profile updated.");
      }
      setModalMode(null);
      reload();
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "Could not save this operator.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleOperator() {
    if (!pendingOperator) return;
    setToggling(true);
    setActionError("");
    try {
      await setOperatorActive(pendingOperator.id, !pendingOperator.isActive);
      setNotice(
        pendingOperator.isActive
          ? "Operator deactivated. Historical records are preserved."
          : "Operator reactivated. They will need to sign in again.",
      );
      setPendingOperator(null);
      reload();
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "Could not update this operator.",
      );
    } finally {
      setToggling(false);
    }
  }

  const columns: TableColumn<AdminOperator>[] = [
    {
      id: "operator",
      header: "Operator",
      cell: (operator) => (
        <div className="min-w-[180px]">
          <p className="font-semibold">{operator.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">{operator.email}</p>
        </div>
      ),
    },
    {
      id: "createdAt",
      header: "Joined",
      cell: (operator) => (
        <span className="whitespace-nowrap text-muted-foreground">
          {formatDate(operator.createdAt)}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (operator) => (
        <AdminStatus value={operator.isActive ? "ACTIVE" : "INACTIVE"} />
      ),
    },
    {
      id: "actions",
      header: "Actions",
      className: "text-right",
      cell: (operator) => (
        <div className="flex justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${operator.name}`}
            onClick={() => openEdit(operator)}
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${operator.isActive ? "Deactivate" : "Reactivate"} ${operator.name}`}
            onClick={() => setPendingOperator(operator)}
          >
            {operator.isActive ? (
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
        title="Operators"
        description="Create operator accounts, update display names, and deactivate access without removing assignment history."
        action={
          <Button type="button" onClick={openCreate}>
            <Plus aria-hidden="true" />
            Add operator
          </Button>
        }
      />
      {notice ? (
        <p role="status" className="mb-4 rounded-xl bg-secondary px-4 py-3 text-sm text-primary">
          {notice}
        </p>
      ) : null}
      {actionError && !modalMode ? (
        <div className="mb-4">
          <AdminError message={actionError} onRetry={() => setActionError("")} />
        </div>
      ) : null}
      <Card className="mb-4 p-4 sm:p-5">
        <form
          className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(searchText.trim());
          }}
        >
          <label className="relative min-w-0">
            <span className="sr-only">Search operators</span>
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search name or email"
              className="pl-9"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Account status
            <select
              value={activeFilter}
              onChange={(event) => {
                setPage(1);
                setActiveFilter(event.target.value as typeof activeFilter);
              }}
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
            >
              <option value="all">All operators</option>
              <option value="true">Active only</option>
              <option value="false">Inactive only</option>
            </select>
          </label>
          <Button type="submit" variant="outline" className="self-end">
            Search
          </Button>
        </form>
      </Card>

      {loading ? (
        <TableSkeleton rows={5} columns={4} />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : data?.data.length ? (
        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            rows={data.data}
            getRowId={(operator) => operator.id}
            label="Operators"
          />
          <Pagination
            page={data.meta.page}
            pageCount={data.meta.totalPages}
            onPageChange={setPage}
          />
        </Card>
      ) : (
        <AdminEmptyState
          title={search ? "No matching operators" : "No operators found"}
          description="Create operator accounts from this page. Inactive operator accounts remain available for historical assignment records."
        />
      )}

      <Modal
        open={modalMode !== null}
        onOpenChange={(open) => {
          if (!open && !saving) setModalMode(null);
        }}
        title={modalMode === "edit" ? "Edit operator" : "Create operator account"}
        description={
          modalMode === "edit"
            ? "Only the display name is editable here. Operators manage their own verified email through authentication."
            : "Create a secure account. The operator role is assigned by the API, never by the client."
        }
      >
        <form
          key={`${modalMode}-${editing?.id ?? "new"}`}
          className="grid gap-4"
          onSubmit={handleSubmit}
        >
          <FormField
            label="Full name"
            name="name"
            defaultValue={editing?.name ?? ""}
            required
            minLength={2}
            maxLength={100}
          />
          {modalMode === "create" ? (
            <>
              <FormField
                label="Email address"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
              <FormField
                label="Phone number"
                name="phone"
                type="tel"
                autoComplete="tel"
                minLength={7}
                maxLength={30}
                required
              />
              <FormField
                label="Temporary password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                hint="At least 12 characters. Share this securely with the operator."
              />
            </>
          ) : null}
          {actionError ? (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
              {actionError}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setModalMode(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : modalMode === "edit" ? "Save changes" : "Create operator"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(pendingOperator)}
        onOpenChange={(open) => {
          if (!open && !toggling) setPendingOperator(null);
        }}
        title={pendingOperator?.isActive ? "Deactivate operator?" : "Reactivate operator?"}
        description={
          pendingOperator?.isActive
            ? "This operator will immediately lose API access and active sessions. Historical requests and records will be retained."
            : "This operator will regain API access and will need to sign in again."
        }
        confirmLabel={toggling ? "Updating…" : pendingOperator?.isActive ? "Deactivate" : "Reactivate"}
        destructive={Boolean(pendingOperator?.isActive)}
        onConfirm={() => void toggleOperator()}
      />
    </div>
  );
}

export { OperatorManagement };
