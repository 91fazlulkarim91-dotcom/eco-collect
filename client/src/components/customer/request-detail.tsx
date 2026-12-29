"use client";

import { ArrowLeft, CheckCircle2, Clock3, MapPin, PackageCheck } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmationDialog } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  cancelCustomerRequest,
  createRequestCheckout,
  fetchCustomerRequest,
} from "@/services/customer-api";
import {
  CustomerError,
  CustomerPageHeading,
  CustomerStatus,
  formatBdt,
  formatDate,
} from "./customer-shared";

const cancelableStatuses = new Set(["REQUESTED", "APPROVED", "SCHEDULED"]);

function RequestDetail({ requestId }: { requestId: string }) {
  const searchParams = useSearchParams();
  const paymentResult = searchParams.get("payment");
  const loadRequest = useCallback(
    () => fetchCustomerRequest(requestId),
    [requestId],
  );
  const { data: request, loading, error, reload } = useAsyncResource(loadRequest);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);
  const checkoutInFlight = useRef(false);

  async function handleCancel() {
    if (!request) return;
    setCanceling(true);
    setActionError("");
    try {
      await cancelCustomerRequest(request.id);
      setConfirmCancel(false);
      setNotice("Your request has been cancelled.");
      reload();
    } catch (cause) {
      setConfirmCancel(false);
      setActionError(cause instanceof Error ? cause.message : "Could not cancel this request.");
    } finally {
      setCanceling(false);
    }

  }

  async function handleCheckout() {
    if (!request) return;
    if (checkoutInFlight.current) return;
    checkoutInFlight.current = true;
    setCheckingOut(true);
    setActionError("");
    try {
      const checkout = await createRequestCheckout(request.id);
      window.location.assign(checkout.url);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not start payment.");
      setCheckingOut(false);
      checkoutInFlight.current = false;
    }
  }

  if (loading) {
    return (
      <div className="grid gap-4">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }
  if (error) return <CustomerError message={error} onRetry={reload} />;
  if (!request) return null;

  const paymentNotice =
    paymentResult === "success"
      ? request.paymentStatus === "PAID"
        ? "Your payment has been confirmed."
        : "Your payment is being confirmed by Stripe. This page will update when confirmation arrives."
      : paymentResult === "cancelled"
        ? "Checkout was cancelled. You can retry payment when ready."
        : "";

  const items = request.items ?? [
    {
      categoryId: request.categoryId,
      categorySnapshot: request.categorySnapshot,
      quantityKg: request.quantity,
      estimatedFee: request.totalPrice,
    },
  ];
  const timeline = [...(request.statusHistory ?? [])].sort(
    (left, right) =>
      new Date(left.changedAt).getTime() - new Date(right.changedAt).getTime(),
  );

  return (
    <div>
      <CustomerPageHeading
        title={request.requestNumber}
        description="Request details, collection status and payment history."
        action={
          <ButtonLink href="/dashboard/requests" variant="outline">
            <ArrowLeft aria-hidden="true" />
            All requests
          </ButtonLink>
        }
      />
      {notice ? (
        <p role="status" className="mb-4 rounded-xl bg-secondary px-4 py-3 text-sm text-primary">{notice}</p>
      ) : null}
      {paymentNotice ? (
        <p role="status" className="mb-4 rounded-xl bg-secondary px-4 py-3 text-sm text-primary">{paymentNotice}</p>
      ) : null}
      {actionError ? (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{actionError}</p>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <div className="grid content-start gap-5">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>Request status</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Created {formatDate(request.createdAt)}
                </p>
              </div>
              <CustomerStatus value={request.status} />
            </CardHeader>
            <CardContent>
              {request.rejectionReason ? (
                <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
                  Reason: {request.rejectionReason}
                </p>
              ) : null}
              {timeline.length ? (
                <ol className="grid">
                  {timeline.map((event, index) => (
                    <li key={`${event.status}-${event.changedAt}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
                      {index < timeline.length - 1 ? (
                        <span aria-hidden="true" className="absolute left-[11px] top-6 h-[calc(100%-12px)] w-px bg-border" />
                      ) : null}
                      <span className={`relative z-10 grid size-6 shrink-0 place-items-center rounded-full ${
                        index === timeline.length - 1 ? "bg-primary text-white" : "bg-secondary text-primary"
                      }`}>
                        {index === timeline.length - 1 ? (
                          <CheckCircle2 aria-hidden="true" className="size-4" />
                        ) : (
                          <Clock3 aria-hidden="true" className="size-3.5" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                          <span className="font-semibold"><CustomerStatus value={event.status} /></span>
                          <span className="text-xs text-muted-foreground">{formatDate(event.changedAt)}</span>
                        </span>
                        {event.note ? (
                          <span className="mt-1 block text-sm text-muted-foreground">{event.note}</span>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-foreground">No status updates have been recorded.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Waste categories</CardTitle>
              <p className="text-sm text-muted-foreground">Saved weights, rates and descriptions for this request.</p>
            </CardHeader>
            <CardContent className="grid gap-3">
              {items.map((item, index) => (
                <div key={`${item.categoryId}-${index}`} className="rounded-xl border border-border p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-semibold">{item.categorySnapshot.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Estimated: {item.quantityKg.toLocaleString()} kg × {formatBdt(item.categorySnapshot.unitPrice)}/kg
                      </p>
                      {request.actualItems?.find((actual) => actual.categoryId === item.categoryId) ? (
                        <p className="mt-1 text-sm font-medium text-primary">
                          Collected: {request.actualItems.find((actual) => actual.categoryId === item.categoryId)?.quantityKg.toLocaleString()} kg
                        </p>
                      ) : null}
                      {item.description ? (
                        <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
                      ) : null}
                    </div>
                    <p className="shrink-0 font-semibold">{formatBdt(item.estimatedFee)}</p>
                  </div>
                  {item.imageUrl ? (
                    <a
                      href={item.imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-block text-sm font-medium text-primary underline"
                    >
                      View waste photo
                    </a>
                  ) : null}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="grid content-start gap-5">
          <Card>
            <CardHeader><CardTitle>Pickup details</CardTitle></CardHeader>
            <CardContent className="grid gap-4 text-sm">
              <div className="flex gap-3">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                <div>
                  <p className="font-medium">{request.areaSnapshot?.name ?? "Service area"}</p>
                  {request.areaSnapshot ? (
                    <p className="text-muted-foreground">{request.areaSnapshot.city}, {request.areaSnapshot.district}</p>
                  ) : null}
                  <p className="mt-1 text-muted-foreground">{request.address}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                <div>
                  <p className="font-medium">{formatDate(request.requestedPickupAt)}</p>
                  {request.timeSlot ? <p className="text-muted-foreground">{request.timeSlot}</p> : null}
                </div>
              </div>
              {request.notes ? (
                <div>
                  <p className="font-medium">Instructions</p>
                  <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{request.notes}</p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Estimate and payment</CardTitle></CardHeader>
            <CardContent className="grid gap-3">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Estimated fee</span>
                <span className="font-semibold">{formatBdt(request.totalPrice)}</span>
              </div>
              {request.actualWeight !== undefined ? (
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Actual collected</span>
                  <span className="font-semibold">{request.actualWeight.toLocaleString()} kg</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Payment status</span>
                {request.paymentStatus ? <CustomerStatus value={request.paymentStatus} /> : <span>—</span>}
              </div>
              {request.payment ? (
                <>
                  <div className="flex items-start justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">Transaction ID</span>
                    <span className="max-w-[65%] break-all text-right font-mono text-xs">
                      {request.payment.gatewayReference ?? request.payment.id}
                    </span>
                  </div>
                  {request.payment.method ? (
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-muted-foreground">Method</span>
                      <span>{request.payment.method.replaceAll("_", " ")}</span>
                    </div>
                  ) : null}
                  {request.paymentStatus === "UNPAID" || request.paymentStatus === "FAILED" ? (
                    <Button type="button" onClick={() => void handleCheckout()} disabled={checkingOut}>
                      {checkingOut ? "Opening secure checkout…" : "Pay securely with Stripe"}
                    </Button>
                  ) : null}
                </>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-secondary/30">
            <CardContent className="flex gap-3 p-4">
              <PackageCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
              <p className="text-sm leading-relaxed text-muted-foreground">
                Your estimate uses the saved rate at request time. The final amount may be updated after the waste is weighed.
              </p>
            </CardContent>
          </Card>

          {cancelableStatuses.has(request.status) ? (
            <Button
              type="button"
              variant="destructive"
              disabled={canceling}
              onClick={() => setConfirmCancel(true)}
            >
              Cancel request
            </Button>
          ) : null}
          <ButtonLink href="/dashboard/payments" variant="outline">
            View payment history
          </ButtonLink>
          <ConfirmationDialog
            open={confirmCancel}
            onOpenChange={(open) => {
              if (!open && !canceling) setConfirmCancel(false);
            }}
            title="Cancel this pickup request?"
            description="This request can no longer be scheduled after it is cancelled. Its unpaid invoice will be voided."
            confirmLabel={canceling ? "Cancelling…" : "Cancel request"}
            destructive
            onConfirm={() => void handleCancel()}
          />
        </div>
      </div>
    </div>
  );
}

export { RequestDetail };
