import { z } from "zod";
import { authenticatedApiRequest } from "./api-client";

const pageMetaSchema = z.object({
  page: z.number(),
  limit: z.number(),
  total: z.number(),
  totalPages: z.number(),
});

const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string(),
  unit: z.enum(["KG", "BAG", "PIECE"]),
  unitPrice: z.number(),
  imageUrl: z.string().optional(),
  acceptedWasteExamples: z.array(z.string()).optional(),
  isActive: z.boolean(),
});
const areaSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  district: z.string(),
  districtBn: z.string().optional(),
  postalCodes: z.array(z.string()),
  division: z.string().optional(),
  divisionCode: z.string().optional(),
  districtCode: z.string().optional(),
  upazila: z.string().optional(),
  upazilaCode: z.string().optional(),
  upazilaNameBn: z.string().optional(),
  nameBn: z.string().optional(),
  isActive: z.boolean(),
});
const locationSchema = z.object({
  code: z.string(),
  level: z.enum(["division", "district", "upazila"]),
  name: z.string(),
  nameBn: z.string(),
  slug: z.string(),
  parentCode: z.string().optional(),
  divisionCode: z.string().optional(),
  divisionName: z.string().optional(),
  divisionNameBn: z.string().optional(),
  districtCode: z.string().optional(),
  districtName: z.string().optional(),
  districtNameBn: z.string().optional(),
  upazilaCode: z.string().optional(),
  upazilaName: z.string().optional(),
  upazilaNameBn: z.string().optional(),
});
const requestStatusSchema = z.enum([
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
]);
const paymentStatusSchema = z.enum([
  "UNPAID",
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
  "CANCELLED",
]);
const paymentMethodSchema = z.enum(["CASH", "CARD", "SSL_COMMERZ", "STRIPE"]);
const requestItemSchema = z.object({
  categoryId: z.string(),
  categorySnapshot: z.object({
    name: z.string(),
    unit: z.enum(["KG", "BAG", "PIECE"]),
    unitPrice: z.number(),
  }),
  quantityKg: z.number(),
  estimatedFee: z.number(),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
});
const actualRequestItemSchema = z.object({
  categoryId: z.string(),
  categoryName: z.string(),
  quantityKg: z.number(),
});
const paymentSchema = z.object({
  id: z.string(),
  requestId: z.string().optional(),
  paymentType: z.enum(["REQUEST", "SUBSCRIPTION"]).optional(),
  subscriptionId: z.string().optional(),
  sessionId: z.string().optional(),
  invoiceId: z.string().optional(),
  amount: z.number(),
  currency: z.string(),
  status: paymentStatusSchema,
  method: paymentMethodSchema.optional(),
  gatewayReference: z.string().optional(),
  createdAt: z.string(),
});
const customerRequestSchema = z.object({
  id: z.string(),
  requestNumber: z.string(),
  customerId: z.string(),
  customerName: z.string(),
  categoryId: z.string(),
  categorySnapshot: z.object({
    name: z.string(),
    unit: z.enum(["KG", "BAG", "PIECE"]),
    unitPrice: z.number(),
  }),
  items: z.array(requestItemSchema).optional(),
  actualItems: z.array(actualRequestItemSchema).optional(),
  actualWeight: z.number().optional(),
  areaId: z.string(),
  areaSnapshot: z.object({
    name: z.string(),
    nameBn: z.string().optional(),
    city: z.string(),
    district: z.string(),
    districtBn: z.string().optional(),
    division: z.string().optional(),
    upazila: z.string().optional(),
    upazilaNameBn: z.string().optional(),
  }).optional(),
  quantity: z.number(),
  totalPrice: z.number(),
  status: requestStatusSchema,
  paymentStatus: paymentStatusSchema.nullable().optional(),
  payment: paymentSchema.nullable().optional(),
  address: z.string(),
  notes: z.string().optional(),
  rejectionReason: z.string().optional(),
  requestedPickupAt: z.string(),
  timeSlot: z.enum(["09:00-12:00", "12:00-15:00", "15:00-18:00"]).optional(),
  statusHistory: z.array(
    z.object({
      status: requestStatusSchema,
      actorId: z.string(),
      note: z.string().optional(),
      changedAt: z.string(),
    }),
  ).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
const profileSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  role: z.literal("CUSTOMER"),
  createdAt: z.string(),
});
const customerSummarySchema = z.object({
  totals: z.object({
    totalRequests: z.number(),
    pendingRequests: z.number(),
    scheduledPickups: z.number(),
    completedCollections: z.number(),
    totalWasteCollectedKg: z.number(),
    totalAmountPaid: z.number(),
  }),
  recentRequests: z.array(customerRequestSchema),
});

export type CustomerCategory = z.infer<typeof categorySchema>;
export type CustomerArea = z.infer<typeof areaSchema>;
export type AdministrativeLocation = z.infer<typeof locationSchema>;
export type CustomerRequest = z.infer<typeof customerRequestSchema>;
export type CustomerPayment = z.infer<typeof paymentSchema>;
export type CustomerProfile = z.infer<typeof profileSchema>;
export type CustomerDashboardSummary = z.infer<typeof customerSummarySchema>;
export type CustomerPage<T> = {
  data: T[];
  meta: z.infer<typeof pageMetaSchema>;
};

function queryString(params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return query.toString();
}

function parseData<T extends z.ZodType>(payload: unknown, schema: T): z.infer<T> {
  const response = z.object({ data: z.unknown() }).parse(payload);
  return schema.parse(response.data);
}

function parsePage<T extends z.ZodType>(
  payload: unknown,
  schema: T,
): CustomerPage<z.infer<T>> {
  const parsed = z.object({
    data: z.array(schema),
    meta: pageMetaSchema,
  }).parse(payload);
  return parsed;
}

export async function fetchActiveCategories() {
  return parsePage(
    await authenticatedApiRequest("/categories?limit=100&sortBy=sortOrder&order=asc"),
    categorySchema,
  );
}

export async function fetchActiveAreas(params: { divisionCode?: string; districtCode?: string; page?: number; q?: string } = {}) {
  return parsePage(
    await authenticatedApiRequest(`/areas/active?${queryString({ limit: 100, sortBy: "name", order: "asc", ...params })}`),
    areaSchema,
  );
}

async function fetchLocations(path: string) {
  const response = z.object({ data: z.array(locationSchema) }).parse(
    await authenticatedApiRequest(path),
  );
  return response.data;
}

export async function fetchDivisions() {
  return fetchLocations("/locations/divisions");
}

export async function fetchDistricts(division: string) {
  return fetchLocations(`/locations/districts?${queryString({ division })}`);
}

export async function fetchUpazilas(params: { division?: string; district?: string; q?: string } = {}) {
  return fetchLocations(`/locations/upazilas?${queryString(params)}`);
}

export async function fetchCustomerDashboardSummary() {
  return parseData(
    await authenticatedApiRequest("/users/me/summary"),
    customerSummarySchema,
  );
}

export async function fetchCustomerRequests(params: {
  page?: number;
  limit?: number;
  q?: string;
  status?: z.infer<typeof requestStatusSchema>;
  sortBy?: "createdAt" | "requestedPickupAt" | "requestNumber" | "status" | "totalPrice";
  order?: "asc" | "desc";
  from?: string;
  to?: string;
} = {}) {
  const payload = await authenticatedApiRequest(
    `/requests?${queryString({ page: 1, limit: 10, sortBy: "createdAt", order: "desc", ...params })}`,
  );
  return parsePage(payload, customerRequestSchema);
}

export async function fetchCustomerRequest(id: string) {
  return parseData(
    await authenticatedApiRequest(`/requests/${encodeURIComponent(id)}`),
    customerRequestSchema,
  );
}

export async function createCustomerRequest(input: {
  submissionKey?: string;
  items: {
    categoryId: string;
    quantityKg: number;
    description?: string;
    imageUrl?: string;
  }[];
  areaId: string;
  divisionCode?: string;
  districtCode?: string;
  upazilaCode?: string;
  address: string;
  requestedPickupAt: string;
  timeSlot: "09:00-12:00" | "12:00-15:00" | "15:00-18:00";
  notes?: string;
}) {
  return parseData(
    await authenticatedApiRequest("/requests", {
      method: "POST",
      body: JSON.stringify(input),
    }),
    customerRequestSchema,
  );
}

export async function cancelCustomerRequest(id: string) {
  return parseData(
    await authenticatedApiRequest(`/requests/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "CANCELLED", note: "Cancelled by customer." }),
    }),
    customerRequestSchema,
  );
}

export async function fetchCustomerPayments(params: {
  page?: number;
  limit?: number;
  status?: z.infer<typeof paymentStatusSchema>;
  method?: z.infer<typeof paymentMethodSchema>;
  q?: string;
} = {}) {
  return parsePage(
    await authenticatedApiRequest(
      `/payments?${queryString({ page: 1, limit: 20, sortBy: "createdAt", order: "desc", ...params })}`,
    ),
    paymentSchema,
  );
}

export async function createRequestCheckout(requestId: string) {
  return parseData(
    await authenticatedApiRequest("/payments/request/checkout", {
      method: "POST",
      body: JSON.stringify({ requestId }),
    }),
    z.object({ sessionId: z.string(), url: z.string().url() }),
  );
}

export async function fetchCustomerProfile() {
  return parseData(
    await authenticatedApiRequest("/users/me/profile"),
    profileSchema,
  );
}

export async function updateCustomerProfile(input: {
  name: string;
  phone: string;
}) {
  return parseData(
    await authenticatedApiRequest("/users/me/profile", {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
    profileSchema,
  );
}

export async function uploadWasteImage(file: File) {
  const payload = await authenticatedApiRequest("/uploads/waste-image", {
    method: "POST",
    headers: { "content-type": file.type },
    body: file,
  });
  return parseData(payload, z.object({ imageUrl: z.string().url() })).imageUrl;
}
