"use client";

import { Image as ImageIcon, Pencil, Plus, Search, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { useCallback, useState, type FormEvent } from "react";
import { AdminEmptyState, AdminError, AdminPageHeading, AdminStatus } from "./admin-shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmationDialog, Modal } from "@/components/ui/modal";
import { DataTable, type TableColumn } from "@/components/ui/data-table";
import { FormField, Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  fetchAdminCategories,
  deleteCategory,
  saveCategory,
  type AdminCategory,
} from "@/services/admin-api";
import { useAdminResource } from "./admin-shared";

const units = ["KG", "BAG", "PIECE"] as const;

function CategoryManagement() {
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [pendingCategory, setPendingCategory] = useState<AdminCategory | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] = useState<AdminCategory | null>(null);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCategories = useCallback(
    () => fetchAdminCategories({ page, q: search }),
    [page, search],
  );
  const { data, loading, error, reload } = useAdminResource(loadCategories);

  function openCreate() {
    setEditing(null);
    setActionError("");
    setModalOpen(true);
  }

  function openEdit(category: AdminCategory) {
    setEditing(category);
    setActionError("");
    setModalOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const imageUrl = String(formData.get("imageUrl") ?? "").trim();
    const icon = String(formData.get("icon") ?? "").trim();
    const acceptedWasteExamples = String(formData.get("acceptedWasteExamples") ?? "")
      .split(",").map((example) => example.trim()).filter(Boolean);

    try {
      await saveCategory(
        {
          name: String(formData.get("name") ?? "").trim(),
          slug: String(formData.get("slug") ?? "").trim(),
          description: String(formData.get("description") ?? "").trim(),
          unit: String(formData.get("unit") ?? "KG") as AdminCategory["unit"],
          unitPrice: Number(formData.get("unitPrice")),
          ...(imageUrl ? { imageUrl } : {}),
          ...(icon ? { icon } : {}),
          acceptedWasteExamples,
          isActive: editing?.isActive ?? true,
          sortOrder: Number(formData.get("sortOrder") ?? 0),
        },
        editing?.id,
      );
      setModalOpen(false);
      setNotice(editing ? "Category updated." : "Category created.");
      reload();
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "Could not save this category.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeCategory() {
    if (!pendingDelete) return;
    setToggling(true);
    setActionError("");
    try {
      await deleteCategory(pendingDelete.id);
      setNotice("Unused category deleted.");
      setPendingDelete(null);
      reload();
    } catch (cause) {
      setPendingDelete(null);
      setActionError(cause instanceof Error ? cause.message : "Could not delete this category.");
    } finally {
      setToggling(false);
    }
  }

  async function toggleCategory() {
    if (!pendingCategory) return;
    setToggling(true);
    setActionError("");
    try {
      const { id, ...category } = pendingCategory;
      await saveCategory(
        { ...category, isActive: !category.isActive },
        id,
      );
      setNotice(
        pendingCategory.isActive
          ? "Category deactivated. Historical requests are preserved."
          : "Category activated.",
      );
      setPendingCategory(null);
      reload();
    } catch (cause) {
      setActionError(
        cause instanceof Error
          ? cause.message
          : "Could not update this category.",
      );
    } finally {
      setToggling(false);
    }
  }

  const columns: TableColumn<AdminCategory>[] = [
    {
      id: "category",
      header: "Category",
      cell: (category) => (
        <div className="flex min-w-[210px] items-center gap-3">
          <div aria-hidden="true" className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary text-primary">
            {category.imageUrl ? <div className="size-full bg-cover bg-center" style={{ backgroundImage: `url("${category.imageUrl}")` }} /> : <ImageIcon className="size-5" />}
          </div>
          <div>
            <p className="font-semibold">{category.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">{category.slug}</p>
            <p className="mt-1 line-clamp-1 max-w-sm text-xs text-muted-foreground">{category.description}</p>
          </div>
        </div>
      ),
    },
    {
      id: "unit",
      header: "Unit price",
      cell: (category) => (
        <span className="whitespace-nowrap">
          ৳{category.unitPrice.toLocaleString("en-BD")} / kg
        </span>
      ),
    },
    {
      id: "displayOrder",
      header: "Display order",
      cell: (category) => category.sortOrder,
    },
    {
      id: "status",
      header: "Status",
      cell: (category) => (
        <AdminStatus value={category.isActive ? "ACTIVE" : "INACTIVE"} />
      ),
    },
    {
      id: "actions",
      header: "Actions",
      className: "text-right",
      cell: (category) => (
        <div className="flex justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${category.name}`}
            onClick={() => openEdit(category)}
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete unused ${category.name}`}
            onClick={() => setPendingDelete(category)}
          >
            <Trash2 aria-hidden="true" className="text-destructive" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${category.isActive ? "Deactivate" : "Activate"} ${category.name}`}
            onClick={() => setPendingCategory(category)}
          >
            {category.isActive ? (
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
        title="Waste categories"
        description="Manage recyclable materials, unit pricing, and public visibility. Deactivation preserves request history."
        action={
          <Button type="button" onClick={openCreate}>
            <Plus aria-hidden="true" />
            New category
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
            <span className="sr-only">Search categories</span>
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search category name or slug"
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
            getRowId={(category) => category.id}
            label="Waste categories"
          />
          <Pagination
            page={data.meta.page}
            pageCount={data.meta.totalPages}
            onPageChange={setPage}
          />
        </Card>
      ) : (
        <AdminEmptyState
          title={search ? "No matching categories" : "No waste categories yet"}
          description={
            search
              ? "Try a different search term."
              : "Create the first category to make it available for collection requests."
          }
        />
      )}

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? "Edit category" : "Create category"}
        description="Set the public details and current collection price. Existing request snapshots will not change."
      >
        <form key={editing?.id ?? "new-category"} className="grid gap-4" onSubmit={handleSave}>
          <FormField
            label="Category name"
            name="name"
            defaultValue={editing?.name ?? ""}
            required
            maxLength={80}
          />
          <FormField
            label="URL slug"
            name="slug"
            defaultValue={editing?.slug ?? ""}
            required
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            maxLength={100}
          />
          <label className="grid gap-2 text-sm font-medium">
            Description
            <textarea
              name="description"
              defaultValue={editing?.description ?? ""}
              required
              maxLength={500}
              rows={3}
              className="w-full resize-y rounded-xl border border-input bg-card px-3.5 py-3 text-sm outline-none focus-visible:border-emerald focus-visible:ring-4 focus-visible:ring-emerald/15"
            />
          </label>
          <FormField
            label="Accepted examples (comma separated)"
            name="acceptedWasteExamples"
            defaultValue={editing?.acceptedWasteExamples?.join(", ") ?? ""}
            maxLength={1000}
            hint="Shown as sorting guidance on category cards."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">
              Unit
              <select
                name="unit"
                defaultValue={editing?.unit ?? "KG"}
                className="h-11 rounded-xl border border-input bg-card px-3 text-sm"
              >
                {units.map((unit) => (
                  <option key={unit} value={unit}>{unit}</option>
                ))}
              </select>
            </label>
            <FormField
              label="Price per kilogram (BDT)"
              name="unitPrice"
              type="number"
              min="0.01"
              max="1000000"
              step="0.01"
              defaultValue={editing?.unitPrice ?? ""}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Image URL (optional)"
              name="imageUrl"
              type="text"
              defaultValue={editing?.imageUrl ?? ""}
              maxLength={2048}
            />
            <FormField
              label="Icon name (optional)"
              name="icon"
              defaultValue={editing?.icon ?? ""}
              maxLength={40}
            />
          </div>
          <FormField
            label="Display order"
            name="sortOrder"
            type="number"
            min="0"
            max="100000"
            step="1"
            defaultValue={editing?.sortOrder ?? 0}
            required
          />
          {actionError ? (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
              {actionError}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : editing ? "Save changes" : "Create category"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(pendingCategory)}
        onOpenChange={(open) => {
          if (!open && !toggling) setPendingCategory(null);
        }}
        title={pendingCategory?.isActive ? "Deactivate category?" : "Activate category?"}
        description={
          pendingCategory?.isActive
            ? "This category will no longer be selectable for new requests. Existing requests and historical prices remain unchanged."
            : "This category will be available for new requests again."
        }
        confirmLabel={toggling ? "Updating…" : pendingCategory?.isActive ? "Deactivate" : "Activate"}
        destructive={Boolean(pendingCategory?.isActive)}
        onConfirm={() => void toggleCategory()}
      />
      <ConfirmationDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => { if (!open && !toggling) setPendingDelete(null); }}
        title="Delete unused category?"
        description={`${pendingDelete?.name ?? "This category"} will be permanently removed only if no collection request references it.`}
        confirmLabel={toggling ? "Deleting…" : "Delete category"}
        destructive
        onConfirm={() => void removeCategory()}
      />
    </div>
  );
}

export { CategoryManagement };
