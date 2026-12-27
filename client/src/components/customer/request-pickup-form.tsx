"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ImagePlus,
  LoaderCircle,
  Recycle,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState, type ChangeEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  createCustomerRequest,
  fetchActiveAreas,
  fetchActiveCategories,
  uploadWasteImage,
  type CustomerCategory,
} from "@/services/customer-api";
import { CustomerEmpty, CustomerError, formatBdt } from "./customer-shared";
import { ApiRequestError } from "@/services/api-client";

type ItemDetails = {
  quantityKg: string;
  description: string;
  imageUrl?: string;
};

const pickupDetailsSchema = z.object({
  areaId: z.string().min(1, "Choose an active pickup service area."),
  address: z.string().trim().min(5, "Enter a pickup address of at least 5 characters."),
  pickupDate: z.string()
    .min(1, "Choose a preferred pickup date.")
    .refine((value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00`)), "Choose a valid pickup date.")
    .refine((value) => value >= getTodayDate(), "Choose today or a future date."),
  timeSlot: z.enum(["09:00-12:00", "12:00-15:00", "15:00-18:00"]).or(z.literal(""))
    .refine((value) => value !== "", "Choose a preferred time slot."),
});

type PickupField = keyof z.infer<typeof pickupDetailsSchema>;

const timeSlots = [
  { value: "09:00-12:00", label: "Morning", hours: "9:00 AM – 12:00 PM" },
  { value: "12:00-15:00", label: "Midday", hours: "12:00 PM – 3:00 PM" },
  { value: "15:00-18:00", label: "Afternoon", hours: "3:00 PM – 6:00 PM" },
] as const;

const stepTitles = [
  "Choose waste",
  "Add details",
  "Pickup details",
  "Review estimate",
  "Submit request",
];

function getTodayDate() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

function RequestPickupForm() {
  const router = useRouter();
  const loadOptions = useCallback(async () => {
    const [categories, firstAreas] = await Promise.all([
      fetchActiveCategories(),
      fetchActiveAreas({ page: 1 }),
    ]);
    const areas = [...firstAreas.data];
    for (let page = 2; page <= firstAreas.meta.totalPages; page += 1) {
      const nextPage = await fetchActiveAreas({ page });
      areas.push(...nextPage.data);
    }
    return {
      categories: categories.data.filter((category) => category.isActive),
      areas: areas.filter((area) => area.isActive),
    };
  }, []);
  const { data: options, loading, error: optionsError, reload } =
    useAsyncResource(loadOptions);
  const [step, setStep] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [details, setDetails] = useState<Record<string, ItemDetails>>({});
  const [areaId, setAreaId] = useState("");
  const [address, setAddress] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [timeSlot, setTimeSlot] =
    useState<(typeof timeSlots)[number]["value"] | "">("");
  const [instructions, setInstructions] = useState("");
  const [uploadingId, setUploadingId] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const submissionKeyRef = useRef("");
  const [submitError, setSubmitError] = useState("");
  const [pickupErrors, setPickupErrors] = useState<Partial<Record<PickupField, string>>>({});

  const selectedCategories = useMemo(
    () => options?.categories.filter((category) => selectedIds.includes(category.id)) ?? [],
    [options, selectedIds],
  );
  const estimatedTotal = selectedCategories.reduce((total, category) => {
    const quantity = Number(details[category.id]?.quantityKg ?? 0);
    return total + Math.round(quantity * category.unitPrice * 100) / 100;
  }, 0);
  const selectedArea = options?.areas.find((area) => area.id === areaId);

  function toggleCategory(categoryId: string) {
    submissionKeyRef.current = "";
    setSelectedIds((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId],
    );
    setDetails((current) => ({
      ...current,
      [categoryId]: current[categoryId] ?? { quantityKg: "", description: "" },
    }));
  }

function updateDetail(
  categoryId: string,
  field: keyof ItemDetails,
  value: string,
) {
  submissionKeyRef.current = "";
  setDetails((current) => ({
    ...current,
    [categoryId]: {
      ...current[categoryId],
      quantityKg: current[categoryId]?.quantityKg ?? "",
      description: current[categoryId]?.description ?? "",
      [field]: value,
    },
  }));
}

  async function handleImageUpload(
    categoryId: string,
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setUploadError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setUploadError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Images must be 5 MB or smaller.");
      return;
    }
    setUploadingId(categoryId);
    try {
      const imageUrl = await uploadWasteImage(file);
      updateDetail(categoryId, "imageUrl", imageUrl);
    } catch (cause) {
      setUploadError(
        cause instanceof Error ? cause.message : "The image could not be uploaded.",
      );
    } finally {
      setUploadingId("");
    }
  }

  function canContinue() {
    if (step === 1) return selectedIds.length > 0;
    if (step === 2) {
      return (
        selectedCategories.length > 0 &&
        selectedCategories.every((category) => {
          const quantity = Number(details[category.id]?.quantityKg);
          return Number.isFinite(quantity) && quantity > 0;
        }) &&
        !uploadingId
      );
    }
    return true;
  }

  function validatePickupDetails() {
    const result = pickupDetailsSchema.safeParse({ areaId, address, pickupDate, timeSlot });
    const nextErrors: Partial<Record<PickupField, string>> = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if ((field === "areaId" || field === "address" || field === "pickupDate" || field === "timeSlot") && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
    }
    if (areaId && !options?.areas.some((area) => area.id === areaId && area.isActive)) {
      nextErrors.areaId = "Choose an active pickup service area from the list.";
    }
    if (!nextErrors.pickupDate && !nextErrors.timeSlot && pickupDate === getTodayDate() && timeSlot) {
      const startsAt = new Date(`${pickupDate}T${timeSlot.slice(0, 5)}:00`);
      if (startsAt.getTime() <= Date.now()) {
        nextErrors.timeSlot = "That pickup slot has already started. Choose a later slot or date.";
      }
    }
    setPickupErrors(nextErrors);
    const firstInvalid = (["areaId", "address", "pickupDate", "timeSlot"] as const)
      .find((field) => Boolean(nextErrors[field]));
    if (firstInvalid) {
      const selectors: Record<PickupField, string> = {
        areaId: '[aria-label="Pickup Service Area"]',
        address: "#pickup-address",
        pickupDate: "#pickup-date",
        timeSlot: "#pickup-time-slot",
      };
      requestAnimationFrame(() => {
        const element = document.querySelector<HTMLElement>(selectors[firstInvalid]);
        element?.scrollIntoView({ behavior: "smooth", block: "center" });
        element?.focus({ preventScroll: true });
      });
      return false;
    }
    return true;
  }

  function updatePickupField(field: PickupField, value: string) {
    submissionKeyRef.current = "";
    const clearRelatedTimeError = field === "pickupDate" || field === "timeSlot";
    if (field === "areaId") setAreaId(value);
    if (field === "address") setAddress(value);
    if (field === "pickupDate") setPickupDate(value);
    if (field === "timeSlot") setTimeSlot(value as typeof timeSlot);
    setPickupErrors((current) => ({
      ...current,
      [field]: undefined,
      ...(clearRelatedTimeError ? { timeSlot: undefined } : {}),
    }));
  }

  function continueStep() {
    if (step === 3 && !validatePickupDetails()) return;
    if (canContinue()) {
      setSubmitError("");
      setStep((current) => Math.min(current + 1, stepTitles.length));
    }
  }

  async function submitRequest() {
    if (submittingRef.current || !timeSlot || !pickupDate) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    const idempotencyKey = submissionKeyRef.current || crypto.randomUUID();
    submissionKeyRef.current = idempotencyKey;
    try {
      const startTime = timeSlot.slice(0, 5);
      const requestedPickupAt = new Date(
        `${pickupDate}T${startTime}:00`,
      ).toISOString();
      const request = await createCustomerRequest({
        submissionKey: idempotencyKey,
        items: selectedCategories.map((category) => ({
          categoryId: category.id,
          quantityKg: Number(details[category.id]?.quantityKg),
          ...(details[category.id]?.description.trim()
            ? { description: details[category.id]?.description.trim() }
            : {}),
          ...(details[category.id]?.imageUrl
            ? { imageUrl: details[category.id]?.imageUrl }
            : {}),
        })),
        areaId,
        address: address.trim(),
        requestedPickupAt,
        timeSlot,
        ...(instructions.trim() ? { notes: instructions.trim() } : {}),
      });
      router.push(`/dashboard/requests/${encodeURIComponent(request.id)}`);
    } catch (cause) {
      const message = cause instanceof ApiRequestError
        ? cause.message
        : cause instanceof TypeError
          ? "We could not reach the EcoCollect server. Check your connection and retry; duplicate submission protection is active."
          : cause instanceof Error && cause.name === "ZodError"
            ? "The server returned an unexpected response. You can retry safely; duplicate submission protection is active."
            : "Your request could not be submitted. Please retry in a moment.";
      setSubmitError(message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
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
  if (optionsError) return <CustomerError message={optionsError} onRetry={reload} />;
  if (!options) return null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 grid grid-cols-5 gap-2" aria-label="Pickup request steps">
        {stepTitles.map((title, index) => {
          const stepNumber = index + 1;
          const complete = stepNumber < step;
          const current = stepNumber === step;
          return (
            <div key={title} className="min-w-0">
              <div
                className={`mb-2 h-1.5 rounded-full ${
                  stepNumber <= step ? "bg-primary" : "bg-muted"
                }`}
              />
              <p
                className={`truncate text-[10px] font-medium sm:text-xs ${
                  current ? "text-primary" : "text-muted-foreground"
                }`}
                aria-current={current ? "step" : undefined}
              >
                <span className="hidden sm:inline">{complete ? "✓ " : `${stepNumber}. `}</span>
                {title}
              </p>
            </div>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{stepTitles[step - 1]}</CardTitle>
          <p className="text-sm text-muted-foreground">
            Step {step} of {stepTitles.length}
          </p>
        </CardHeader>
        <CardContent>
          {step === 1 ? (
            <div>
              <p className="mb-4 text-sm text-muted-foreground">
                Select one or more active categories. Current collection rates are shown per kilogram.
              </p>
              {options.categories.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {options.categories.map((category: CustomerCategory) => {
                    const selected = selectedIds.includes(category.id);
                    return (
                      <button
                        key={category.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleCategory(category.id)}
                        className={`flex min-h-24 items-center justify-between gap-4 rounded-2xl border p-4 text-left transition ${
                          selected
                            ? "border-primary bg-secondary/60 ring-2 ring-primary/15"
                            : "border-border bg-card hover:border-primary/40 hover:bg-muted/30"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-emerald-50 text-primary">
                            {category.imageUrl ? <Image src={category.imageUrl} alt="" fill sizes="48px" unoptimized className="object-cover" /> : <Recycle aria-hidden="true" className="size-5" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-semibold">{category.name}</span>
                            <span className="mt-1 line-clamp-2 block text-xs text-muted-foreground">
                              {category.description}
                            </span>
                            {category.acceptedWasteExamples?.length ? <span className="mt-1 line-clamp-1 block text-[11px] text-muted-foreground">Examples: {category.acceptedWasteExamples.join(", ")}</span> : null}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-sm font-semibold">
                            {formatBdt(category.unitPrice)}
                          </span>
                          <span className="text-xs text-muted-foreground">per kg</span>
                          <span className={`mt-2 grid size-6 place-items-center rounded-full border ${
                            selected ? "border-primary bg-primary text-white" : "border-border"
                          }`}>
                            {selected ? <Check aria-hidden="true" className="size-4" /> : null}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <CustomerEmpty
                  title="No active waste categories"
                  description="Pickup requests will be available when EcoCollect adds collection categories."
                />
              )}
            </div>
          ) : null}

          {step === 2 ? (
            <div className="grid gap-4">
              <p className="text-sm text-muted-foreground">
                Enter an estimated weight for each selected category. Add sorting details or an optional photo to help the collection team.
              </p>
              {selectedCategories.map((category) => {
                const item = details[category.id] ?? { quantityKg: "", description: "" };
                return (
                  <section key={category.id} className="rounded-2xl border border-border p-4 sm:p-5">
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">{category.name}</h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatBdt(category.unitPrice)} per kg
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Remove ${category.name}`}
                        onClick={() => toggleCategory(category.id)}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField
                        label="Estimated weight (kg)"
                        type="number"
                        min="0.1"
                        max="100000"
                        step="0.1"
                        required
                        value={item.quantityKg}
                        onChange={(event) =>
                          updateDetail(category.id, "quantityKg", event.target.value)
                        }
                        hint="An estimate is fine; the final amount may reflect the collected weight."
                      />
                      <label className="grid gap-2 text-sm font-medium">
                        Description (optional)
                        <textarea
                          rows={3}
                          maxLength={500}
                          value={item.description}
                          onChange={(event) =>
                            updateDetail(category.id, "description", event.target.value)
                          }
                          className="w-full resize-y rounded-xl border border-input bg-card px-3.5 py-3 text-sm outline-none focus-visible:border-emerald focus-visible:ring-4 focus-visible:ring-emerald/15"
                          placeholder="Anything the collector should know about this waste?"
                        />
                      </label>
                    </div>
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                      <label className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 self-start rounded-xl border border-border px-3 text-sm font-medium transition hover:bg-muted">
                        {uploadingId === category.id ? (
                          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                        ) : (
                          <ImagePlus aria-hidden="true" className="size-4" />
                        )}
                        {uploadingId === category.id
                          ? "Uploading…"
                          : item.imageUrl
                            ? "Replace photo"
                            : "Add waste photo"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={Boolean(uploadingId)}
                          onChange={(event) => void handleImageUpload(category.id, event)}
                        />
                      </label>
                      <span className="text-xs text-muted-foreground">JPEG, PNG or WebP · up to 5 MB</span>
                      {item.imageUrl ? (
                        <a
                          href={item.imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-medium text-primary underline"
                        >
                          Uploaded image
                        </a>
                      ) : null}
                    </div>
                    {uploadError ? <p role="alert" className="mt-3 text-sm text-destructive">{uploadError}</p> : null}
                  </section>
                );
              })}
              {!selectedCategories.length ? (
                <CustomerEmpty
                  title="No categories selected"
                  description="Go back and select at least one active category."
                />
              ) : null}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-4 sm:col-span-2">
                {options.areas.length ? (
                  <SearchableSelect
                    label="Pickup Service Area"
                    value={areaId}
                    onChange={(value) => updatePickupField("areaId", value)}
                    placeholder="Search your Thana / Upazila..."
                    error={pickupErrors.areaId}
                    options={options.areas.map((area) => ({
                      value: area.id,
                      label: `${area.upazila ?? area.name} — ${area.district}`,
                      searchText: `${area.name} ${area.nameBn ?? ""} ${area.upazilaNameBn ?? ""} ${area.districtBn ?? ""} ${area.district}`,
                    }))}
                  />
                ) : (
                  <div className="rounded-xl border border-border bg-muted/30 p-4">
                    <p className="font-medium">No active pickup service areas are available.</p>
                    <p className="mt-1 text-sm text-muted-foreground">Please check again later or contact EcoCollect support.</p>
                  </div>
                )}
              </div>
              <label className="grid gap-2 text-sm font-medium sm:col-span-2">
                Pickup address
                <textarea
                  value={address}
                  onChange={(event) => updatePickupField("address", event.target.value)}
                  id="pickup-address"
                  aria-invalid={Boolean(pickupErrors.address)}
                  aria-describedby={pickupErrors.address ? "pickup-address-error" : undefined}
                  required
                  minLength={5}
                  maxLength={500}
                  rows={3}
                  placeholder="House, road, neighborhood and any useful directions"
                  className="w-full resize-y rounded-xl border border-input bg-card px-3.5 py-3 text-sm outline-none focus-visible:border-emerald focus-visible:ring-4 focus-visible:ring-emerald/15"
                />
                {pickupErrors.address ? <p id="pickup-address-error" role="alert" className="text-xs text-destructive sm:col-span-2">{pickupErrors.address}</p> : null}
              </label>
              <FormField
                label="Preferred date"
                id="pickup-date"
                type="date"
                min={getTodayDate()}
                value={pickupDate}
                onChange={(event) => updatePickupField("pickupDate", event.target.value)}
                error={pickupErrors.pickupDate}
                required
              />
              <label className="grid gap-2 text-sm font-medium">
                Preferred time slot
                <select
                  id="pickup-time-slot"
                  required
                  value={timeSlot}
                  onChange={(event) =>
                    updatePickupField("timeSlot", event.target.value)
                  }
                  aria-invalid={Boolean(pickupErrors.timeSlot)}
                  aria-describedby={pickupErrors.timeSlot ? "pickup-time-slot-error" : undefined}
                  className="h-11 rounded-xl border border-input bg-card px-3 text-sm"
                >
                  <option value="">Choose a time</option>
                  {timeSlots.map((slot) => (
                    <option key={slot.value} value={slot.value}>
                      {slot.label} · {slot.hours}
                    </option>
                  ))}
                </select>
                {pickupErrors.timeSlot ? <p id="pickup-time-slot-error" role="alert" className="text-xs text-destructive">{pickupErrors.timeSlot}</p> : null}
              </label>
              <label className="grid gap-2 text-sm font-medium sm:col-span-2">
                Pickup instructions (optional)
                <textarea
                  value={instructions}
                  onChange={(event) => {
                    submissionKeyRef.current = "";
                    setInstructions(event.target.value);
                  }}
                  maxLength={1000}
                  rows={3}
                  placeholder="Gate code, contact preference or access instructions"
                  className="w-full resize-y rounded-xl border border-input bg-card px-3.5 py-3 text-sm outline-none focus-visible:border-emerald focus-visible:ring-4 focus-visible:ring-emerald/15"
                />
              </label>
              {selectedArea ? (
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Service in {selectedArea.upazila ?? selectedArea.name}, {selectedArea.district}
                  {selectedArea.postalCodes.length
                    ? ` · postal codes ${selectedArea.postalCodes.join(", ")}`
                    : ""}
                </p>
              ) : null}
            </div>
          ) : null}

          {step === 4 ? (
            <div className="grid gap-4">
              <div className="grid gap-3">
                {selectedCategories.map((category) => {
                  const quantity = Number(details[category.id]?.quantityKg ?? 0);
                  const fee = Math.round(quantity * category.unitPrice * 100) / 100;
                  return (
                    <div key={category.id} className="flex flex-col gap-2 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold">{category.name}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {quantity.toLocaleString()} kg × {formatBdt(category.unitPrice)}/kg
                        </p>
                        {details[category.id]?.description ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {details[category.id]?.description}
                          </p>
                        ) : null}
                      </div>
                      <p className="font-semibold">{formatBdt(fee)}</p>
                    </div>
                  );
                })}
              </div>
              <Card className="bg-secondary/40 shadow-none">
                <CardContent className="grid gap-3 p-4 sm:p-5">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">Pickup area</span>
                    <span className="text-right font-medium">
                      {selectedArea
                        ? `${selectedArea.upazila ?? selectedArea.name} — ${selectedArea.district}`
                        : "Select an area"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">Pickup address</span>
                    <span className="max-w-[65%] text-right font-medium">{address}</span>
                  </div>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">Preferred pickup</span>
                    <span className="text-right font-medium">
                      {pickupDate} · {timeSlots.find((slot) => slot.value === timeSlot)?.hours}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-border pt-3">
                    <span className="font-semibold">Estimated fee</span>
                    <span className="text-lg font-bold text-primary">{formatBdt(estimatedTotal)}</span>
                  </div>
                </CardContent>
              </Card>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Rates shown use current category prices and your estimated weights. Final fees may be adjusted to the verified collected weight. Category names and rates are saved with this request.
              </p>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="grid gap-5">
              <div className="rounded-2xl bg-secondary/50 p-5 text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-full bg-white text-primary shadow-sm">
                  <CheckCircle2 aria-hidden="true" className="size-6" />
                </span>
                <h3 className="mt-3 text-lg font-semibold">Ready to submit?</h3>
                <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                  Your request will be saved as requested and an unpaid invoice will be created for the estimated fee.
                </p>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border p-4">
                <div>
                  <p className="font-semibold">{selectedCategories.length} waste categories</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {selectedCategories.reduce(
                      (total, category) =>
                        total + Number(details[category.id]?.quantityKg ?? 0),
                      0,
                    ).toLocaleString()} kg estimated
                  </p>
                </div>
                <p className="text-lg font-bold">{formatBdt(estimatedTotal)}</p>
              </div>
              {submitError ? (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
                  {submitError}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-6 flex flex-col-reverse justify-between gap-3 border-t border-border pt-5 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={step === 1 || submitting}
              onClick={() => setStep((current) => Math.max(current - 1, 1))}
            >
              <ArrowLeft aria-hidden="true" />
              Back
            </Button>
            {step < 5 ? (
              <Button
                type="button"
                onClick={continueStep}
                disabled={step !== 3 && !canContinue()}
              >
                Continue
                <ArrowRight aria-hidden="true" />
              </Button>
            ) : (
              <Button type="button" disabled={submitting} onClick={() => void submitRequest()}>
                {submitting ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                ) : (
                  <Check aria-hidden="true" />
                )}
                {submitting ? "Submitting…" : "Submit pickup request"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export { RequestPickupForm };
