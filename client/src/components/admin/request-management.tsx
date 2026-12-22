"use client";

import { ClipboardCheck, Search, UserRoundCheck } from "lucide-react";
import { useCallback, useMemo, useState, type FormEvent } from "react";
import {
  AdminEmptyState,
  AdminError,
  AdminPageHeading,
  AdminStatus,
  formatBdt,
  formatDate,
  useAdminResource,
} from "./admin-shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, type TableColumn } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { ConfirmationDialog, Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  assignRequest,
  fetchAdminOperators,
  fetchAdminRequests,
  rejectRequest,
  type AdminOperator,
  type AdminRequest,
} from "@/services/admin-api";

const requestStatuses = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "PENDING",
  "ASSIGNED",
  "ACCEPTED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "REJECTED",
] as const;
const paymentStatuses = ["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED", "CANCELLED"] as const;
const assignableStatuses = new Set(["REQUESTED", "APPROVED", "SCHEDULED", "PENDING", "ASSIGNED", "ACCEPTED"]);

type AssignmentConfirmation = {
  request: AdminRequest;
  operatorId: string;
};

function RequestManagement() {
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [assignmentRequest, setAssignmentRequest] = useState<AdminRequest | null>(null);
  const [selectedOperatorId, setSelectedOperatorId] = useState("");
  const [rejectionRequest, setRejectionRequest] = useState<AdminRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [assignmentConfirmation, setAssignmentConfirmation] =
    useState<AssignmentConfirmation | null>(null);
  const [rejectionConfirmation, setRejectionConfirmation] =
    useState<{ request: AdminRequest; reason: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRequests = useCallback(
    () =>
      fetchAdminRequests({
        page,
        q: search,
        status: statusFilter
          ? (statusFilter as (typeof requestStatuses)[number])
          : undefined,
        paymentStatus: paymentFilter
          ? (paymentFilter as (typeof paymentStatuses)[number])
          : undefined,
      }),
    [page, paymentFilter, search, statusFilter],
  );
  const loadOperators = useCallback(
    () => fetchAdminOperators({ limit: 100, isActive: "true" }),
    [],
  );
  const {
    data: requestPage,
    loading,
    error,
    reload: reloadRequests,
  } = useAdminResource(loadRequests);
  const {
    data: operatorsPage,
    loading: operatorsLoading,
    error: operatorsError,
    reload: reloadOperators,
  } = useAdminResource(loadOperators);
  const operators = useMemo(() => operatorsPage?.data ?? [], [operatorsPage]);
  const operatorNames = useMemo(
    () => new Map(operators.map((operator) => [operator.id, operator.name])),
    [operators],
  );

  function openAssignment(request: AdminRequest) {
    setActionError("");
    setSelectedOperatorId(
      request.assignedOperatorId &&
        operators.some((operator) => operator.id === request.assignedOperatorId)
        ? request.assignedOperatorId
        : "",
    );
    setAssignmentRequest(request);
  }

  function openRejection(request: AdminRequest) {
    setActionError("");
    setRejectionReason("");
    setRejectionRequest(request);
  }

  function reviewAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!assignmentRequest || !selectedOperatorId) return;
    setAssignmentConfirmation({
      request: assignmentRequest,
      operatorId: selectedOperatorId,
    });
    setAssignmentRequest(null);
  }

  function reviewRejection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rejectionRequest || rejectionReason.trim().length < 5) return;
    setRejectionConfirmation({
      request: rejectionRequest,
      reason: rejectionReason.trim(),
    });
    setRejectionRequest(null);
  }

  async function confirmAssignment() {
    if (!assignmentConfirmation) return;
    setSaving(true);
    setActionError("");
    try {
      await assignRequest(
        assignmentConfirmation.request.id,
        assignmentConfirmation.operatorId,
      );
      setNotice(
        `Request ${assignmentConfirmation.request.requestNumber} was approved and assigned. Notifications were sent to affected users.`,
      );
      setAssignmentConfirmation(null);
      reloadRequests();
    } catch (cause) {
      setAssignmentConfirmation(null);
      setActionError(
        cause instanceof Error ? cause.message : "Could not assign this request.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmRejection() {
    if (!rejectionConfirmation) return;
    setSaving(true);
    setActionError("");
    try {
      await rejectRequest(
        rejectionConfirmation.request.id,
        rejectionConfirmation.reason,
      );
      setNotice(
        `Request ${rejectionConfirmation.request.requestNumber} was rejected. The customer was notified.`,
      );
      setRejectionConfirmation(null);
      reloadRequests();
    } catch (cause) {
      setRejectionConfirmation(null);
      setActionError(
        cause instanceof Error ? cause.message : "Could not reject this request.",
      );
    } finally {
      setSaving(false);
    }
  }

  const columns: TableColumn<AdminRequest>[] = [
    {
      id: "request",
      header: "Request",
      cell: (request) => (
        <div className="min-w-[170px]">
          <p className="font-semibold">{request.requestNumber}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {request.categorySnapshot.name} · {request.quantity} {request.categorySnapshot.unit.toLowerCase()}
          </p>
          <p className="mt-1 max-w-[220px] truncate text-xs text-muted-foreground">
            {request.address}
          </p>
        </div>
      ),
    },
    {
      id: "customer",
      header: "Customer",
      cell: (request) => <span className="whitespace-nowrap">{request.customerName}</span>,
    },
    {
      id: "pickup",
      header: "Requested pickup",
      cell: (request) => (
        <span className="whitespace-nowrap text-muted-foreground">
          {formatDate(request.requestedPickupAt)}
        </span>
      ),
    },
    {
      id: "amount",
      header: "Total",
      cell: (request) => (
        <div className="whitespace-nowrap">
          <p className="font-medium">{formatBdt(request.totalPrice)}</p>
          {request.assignedOperatorId ? (
            <p className="mt-1 text-xs text-muted-foreground">
              {operatorNames.get(request.assignedOperatorId) ?? "Operator assigned"}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: "payment",
      header: "Payment",
      cell: (request) =>
        request.paymentStatus ? (
          <AdminStatus value={request.paymentStatus} />
        ) : (
          <span className="text-xs text-muted-foreground">No invoice</span>
        ),
    },
    {
      id: "status",
      header: "Status",
      cell: (request) => <AdminStatus value={request.status} />,
    },
    {
      id: "actions",
      header: "Actions",
      className: "text-right",
      cell: (request) => (
        <div className="flex justify-end gap-2">
          {assignableStatuses.has(request.status) ? (
            <Button
              type="button"
              size="sm"
              variant={request.status === "REQUESTED" || request.status === "PENDING" ? "default" : "outline"}
              onClick={() => openAssignment(request)}
            >
              <UserRoundCheck aria-hidden="true" />
              {request.status === "REQUESTED" || request.status === "PENDING" ? "Approve & assign" : "Reassign"}
            </Button>
          ) : null}
          {request.status === "REQUESTED" || request.status === "PENDING" ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => openRejection(request)}
            >
              Reject
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeading
        title="Collection requests"
        description="Search requests by their reference number or customer. Approve and assign pending work, reassign before collection starts, or reject pending requests with a reason."
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              reloadRequests();
              reloadOperators();
            }}
          >
            <ClipboardCheck aria-hidden="true" />
            Refresh
          </Button>
        }
      />

      {notice ? (
        <p role="status" className="mb-4 rounded-xl bg-secondary px-4 py-3 text-sm text-primary">
          {notice}
        </p>
      ) : null}
      {actionError ? (
        <div className="mb-4">
          <AdminError message={actionError} onRetry={() => setActionError("")} />
        </div>
      ) : null}

      <Card className="mb-4 p-4 sm:p-5">
        <form
          className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_190px_190px_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(searchText.trim());
          }}
        >
          <label className="relative min-w-0">
            <span className="sr-only">Search by request number or customer</span>
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Request number or customer"
              className="pl-9"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Request status
            <select
              value={statusFilter}
              onChange={(event) => {
                setPage(1);
                setStatusFilter(event.target.value);
              }}
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
            >
              <option value="">All statuses</option>
              {requestStatuses.map((status) => (
                <option key={status} value={status}>
                  {status.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Payment status
            <select
              value={paymentFilter}
              onChange={(event) => {
                setPage(1);
                setPaymentFilter(event.target.value);
              }}
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
            >
              <option value="">All payments</option>
              {paymentStatuses.map((status) => (
                <option key={status} value={status}>
                  {status.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" variant="outline" className="self-end">
            Search
          </Button>
        </form>
      </Card>

      {operatorsError ? (
        <div className="mb-4">
          <AdminError message={`Could not load active operators: ${operatorsError}`} onRetry={reloadOperators} />
        </div>
      ) : null}
      {loading ? (
        <TableSkeleton rows={6} columns={7} />
      ) : error ? (
        <AdminError message={error} onRetry={reloadRequests} />
      ) : requestPage?.data.length ? (
        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            rows={requestPage.data}
            getRowId={(request) => request.id}
            label="Collection requests"
          />
          <Pagination
            page={requestPage.meta.page}
            pageCount={requestPage.meta.totalPages}
            onPageChange={setPage}
          />
        </Card>
      ) : (
        <AdminEmptyState
          title={search || statusFilter || paymentFilter ? "No matching requests" : "No collection requests yet"}
          description={
            search || statusFilter || paymentFilter
              ? "Try changing the search term or clearing one of the filters."
              : "Customer collection requests will appear here when submitted."
          }
        />
      )}

      <Modal
        open={Boolean(assignmentRequest)}
        onOpenChange={(open) => {
          if (!open && !saving) setAssignmentRequest(null);
        }}
        title={assignmentRequest?.assignedOperatorId ? "Reassign collection request" : "Approve and assign request"}
        description={
          assignmentRequest
            ? `${assignmentRequest.requestNumber} for ${assignmentRequest.customerName}. Only active operators can be assigned.`
            : undefined
        }
      >
        <form className="grid gap-4" onSubmit={reviewAssignment}>
          <label className="grid gap-2 text-sm font-medium">
            Active operator
            <select
              required
              value={selectedOperatorId}
              onChange={(event) => setSelectedOperatorId(event.target.value)}
              disabled={operatorsLoading || Boolean(operatorsError)}
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm"
            >
              <option value="">
                {operatorsLoading ? "Loading active operators…" : "Select an operator"}
              </option>
              {operators.map((operator: AdminOperator) => (
                <option key={operator.id} value={operator.id}>
                  {operator.name} · {operator.email}
                </option>
              ))}
            </select>
            {!operatorsLoading && !operatorsError && operators.length === 0 ? (
              <span className="text-xs text-destructive">
                No active operators are available. Activate or create an operator before assigning.
              </span>
            ) : null}
          </label>
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setAssignmentRequest(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!selectedOperatorId || operatorsLoading || Boolean(operatorsError)}>
              Continue to confirmation
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(rejectionRequest)}
        onOpenChange={(open) => {
          if (!open && !saving) setRejectionRequest(null);
        }}
        title="Reject collection request"
        description={
          rejectionRequest
            ? `Provide a clear reason for ${rejectionRequest.requestNumber}. The customer will be notified.`
            : undefined
        }
      >
        <form className="grid gap-4" onSubmit={reviewRejection}>
          <label className="grid gap-2 text-sm font-medium">
            Rejection reason
            <textarea
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              required
              minLength={5}
              maxLength={500}
              rows={4}
              className="w-full resize-y rounded-xl border border-input bg-card px-3.5 py-3 text-sm outline-none focus-visible:border-emerald focus-visible:ring-4 focus-visible:ring-emerald/15"
              placeholder="Explain why this request cannot be accepted."
            />
            <span className="text-xs text-muted-foreground">At least 5 characters, up to 500.</span>
          </label>
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setRejectionRequest(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={rejectionReason.trim().length < 5}>
              Review rejection
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(assignmentConfirmation)}
        onOpenChange={(open) => {
          if (!open && !saving) setAssignmentConfirmation(null);
        }}
        title="Confirm assignment?"
        description={
          assignmentConfirmation
            ? `${assignmentConfirmation.request.requestNumber} will be assigned to ${operatorNames.get(assignmentConfirmation.operatorId) ?? "the selected operator"}. The customer and operator will be notified.`
            : ""
        }
        confirmLabel={saving ? "Assigning…" : "Confirm assignment"}
        onConfirm={() => void confirmAssignment()}
      />

      <ConfirmationDialog
        open={Boolean(rejectionConfirmation)}
        onOpenChange={(open) => {
          if (!open && !saving) setRejectionConfirmation(null);
        }}
        title="Confirm request rejection?"
        description={
          rejectionConfirmation
            ? `${rejectionConfirmation.request.requestNumber} will be rejected. Its pending invoice, if any, will be cancelled and the customer will receive the reason.`
            : ""
        }
        confirmLabel={saving ? "Rejecting…" : "Confirm rejection"}
        destructive
        onConfirm={() => void confirmRejection()}
      />
    </div>
  );
}

export { RequestManagement };
