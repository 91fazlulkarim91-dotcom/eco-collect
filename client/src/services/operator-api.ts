import { z } from "zod";
import { authenticatedApiRequest } from "./api-client";

const requestStatusSchema = z.enum([
  "REQUESTED", "APPROVED", "SCHEDULED", "PENDING", "ASSIGNED", "ACCEPTED",
  "IN_PROGRESS", "COMPLETED", "CANCELLED", "REJECTED",
]);
const categoryLineSchema = z.object({
  categoryId: z.string(),
  categorySnapshot: z.object({ name: z.string(), unit: z.enum(["KG", "BAG", "PIECE"]) }),
  quantityKg: z.number(),
});
const actualLineSchema = z.object({
  categoryId: z.string(),
  categoryName: z.string(),
  quantityKg: z.number(),
});
const operatorRequestSchema = z.object({
  id: z.string(),
  requestNumber: z.string(),
  customerName: z.string(),
  categoryId: z.string(),
  status: requestStatusSchema,
  requestedPickupAt: z.string(),
  timeSlot: z.string().optional(),
  address: z.string(),
  notes: z.string().optional(),
  categorySnapshot: z.object({ name: z.string(), unit: z.enum(["KG", "BAG", "PIECE"]) }),
  quantity: z.number(),
  items: z.array(categoryLineSchema).optional(),
  actualItems: z.array(actualLineSchema).optional(),
  actualWeight: z.number().optional(),
});
const pageSchema = z.object({
  data: z.array(operatorRequestSchema),
  meta: z.object({ page: z.number(), limit: z.number(), total: z.number(), totalPages: z.number() }),
});

export type OperatorRequest = z.infer<typeof operatorRequestSchema>;
export type OperatorRequestPage = z.infer<typeof pageSchema>;

function parseRequest(payload: unknown) {
  return z.object({ data: operatorRequestSchema }).parse(payload).data;
}

export async function fetchOperatorRequests(params: {
  page?: number;
  limit?: number;
  q?: string;
  status?: z.infer<typeof requestStatusSchema>;
} = {}): Promise<OperatorRequestPage> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ limit: 20, sortBy: "requestedPickupAt", order: "asc", ...params })) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return pageSchema.parse(await authenticatedApiRequest(`/requests?${query.toString()}`));
}

export async function updateOperatorRequestStatus(
  id: string,
  status: "ACCEPTED" | "IN_PROGRESS" | "COMPLETED",
) {
  return parseRequest(await authenticatedApiRequest(`/requests/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  }));
}

export async function saveOperatorActualWeights(
  id: string,
  items: { categoryId: string; quantityKg: number }[],
) {
  return parseRequest(await authenticatedApiRequest(`/requests/${encodeURIComponent(id)}/actual-weights`, {
    method: "PATCH",
    body: JSON.stringify({ items }),
  }));
}
