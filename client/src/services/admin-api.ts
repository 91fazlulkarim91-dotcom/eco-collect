import { z } from "zod";
import { authenticatedApiRequest } from "./api-client";

export { ApiRequestError as AdminApiError } from "./api-client";
export const adminApiRequest = authenticatedApiRequest;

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
  icon: z.string().optional(),
  isActive: z.boolean(),
  sortOrder: z.number(),
});

const areaSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().optional(),
  city: z.string(),
  district: z.string(),
  districtBn: z.string().optional(),
  nameBn: z.string().optional(),
  division: z.string().optional(),
  divisionCode: z.string().optional(),
  districtCode: z.string().optional(),
  upazila: z.string().optional(),
  upazilaCode: z.string().optional(),
  upazilaNameBn: z.string().optional(),
  postalCodes: z.array(z.string()),
  isActive: z.boolean(),
});

const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(["ADMIN", "OPERATOR", "CUSTOMER"]),
  isActive: z.boolean(),
  createdAt: z.string().or(z.date()),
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

const requestSchema = z.object({
  id: z.string(),
  requestNumber: z.string(),
  customerId: z.string(),
  customerName: z.string(),
  categorySnapshot: z.object({
    name: z.string(),
    unit: z.enum(["KG", "BAG", "PIECE"]),
    unitPrice: z.number(),
  }),
  quantity: z.number(),
  totalPrice: z.number(),
  status: requestStatusSchema,
  paymentStatus: paymentStatusSchema.nullable().optional(),
  assignedOperatorId: z.string().optional(),
  requestedPickupAt: z.string().or(z.date()),
  address: z.string(),
  rejectionReason: z.string().optional(),
});

export type AdminCategory = z.infer<typeof categorySchema>;
export type AdminArea = z.infer<typeof areaSchema>;
export const adminLocationSchema = z.object({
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
export type AdminLocation = z.infer<typeof adminLocationSchema>;
export type AdminOperator = z.infer<typeof userSchema>;
export type AdminRequest = z.infer<typeof requestSchema>;
export type PageResult<T> = {
  data: T[];
  meta: z.infer<typeof pageMetaSchema>;
};

function pageResultSchema<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    data: z.array(itemSchema),
    meta: pageMetaSchema,
  });
}

async function getPage<T extends z.ZodType>(
  path: string,
  itemSchema: T,
): Promise<PageResult<z.infer<T>>> {
  return pageResultSchema(itemSchema).parse(await adminApiRequest(path));
}

async function getData<T extends z.ZodType>(
  path: string,
  schema: T,
  init?: RequestInit,
): Promise<z.infer<T>> {
  const response = z.object({ data: z.unknown() }).parse(
    await adminApiRequest(path, init),
  );
  return schema.parse(response.data);
}

function queryString(params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return query.toString();
}

export async function fetchAdminCategories(params: {
  page?: number;
  limit?: number;
  q?: string;
} = {}) {
  return getPage(
    `/categories/manage?${queryString({ page: 1, limit: 20, ...params })}`,
    categorySchema,
  );
}

export async function saveCategory(
  input: Omit<AdminCategory, "id">,
  id?: string,
) {
  return getData(
    id ? `/categories/${encodeURIComponent(id)}` : "/categories",
    categorySchema,
    {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(input),
    },
  );
}

export async function deleteCategory(id: string) {
  await adminApiRequest(`/categories/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function fetchAdminOperators(params: {
  page?: number;
  limit?: number;
  q?: string;
  isActive?: "true" | "false";
} = {}) {
  return getPage(
    `/users/manage?${queryString({
      page: 1,
      limit: 20,
      role: "OPERATOR",
      sortBy: "createdAt",
      order: "desc",
      ...params,
    })}`,
    userSchema,
  );
}

export async function fetchAdminCustomers(params: {
  page?: number;
  limit?: number;
  q?: string;
  isActive?: "true" | "false";
} = {}) {
  return getPage(
    `/users/manage?${queryString({
      page: 1,
      limit: 20,
      role: "CUSTOMER",
      sortBy: "createdAt",
      order: "desc",
      ...params,
    })}`,
    userSchema,
  );
}

export async function setCustomerActive(id: string, isActive: boolean) {
  return getData(
    `/users/manage/customers/${encodeURIComponent(id)}/status`,
    userSchema,
    { method: "PATCH", body: JSON.stringify({ isActive }) },
  );
}

export async function createOperator(input: {
  name: string;
  email: string;
  password: string;
  phone: string;
}) {
  return getData("/users/operators", userSchema, {
      method: "POST",
      body: JSON.stringify(input),
    });
}

export async function renameOperator(id: string, name: string) {
  return getData(
    `/users/manage/${encodeURIComponent(id)}`,
    userSchema,
    {
      method: "PATCH",
      body: JSON.stringify({ name }),
    },
  );
}

export async function setOperatorActive(id: string, isActive: boolean) {
  return getData(
      `/users/manage/${encodeURIComponent(id)}/status`,
      userSchema,
      { method: "PATCH", body: JSON.stringify({ isActive }) },
  );
}

export async function fetchAdminAreas(params: {
  page?: number;
  limit?: number;
  q?: string;
  divisionCode?: string;
  districtCode?: string;
  isActive?: boolean;
} = {}) {
  return getPage(
    `/areas/manage?${queryString({ page: 1, limit: 20, ...params, isActive: params.isActive === undefined ? undefined : String(params.isActive) })}`,
    areaSchema,
  );
}

export async function fetchAllAdminAreas(params: { isActive?: boolean } = {}) {
  const first = await fetchAdminAreas({ page: 1, limit: 100, isActive: params.isActive });
  const all = [...first.data];
  for (let page = 2; page <= first.meta.totalPages; page += 1) {
    const result = await fetchAdminAreas({ page, limit: 100, isActive: params.isActive });
    all.push(...result.data);
  }
  return all;
}

export async function fetchAdminLocations() {
  const response = z.object({ data: z.array(adminLocationSchema) }).parse(
    await adminApiRequest("/locations/upazilas"),
  );
  return response.data;
}

export async function saveArea(input: Omit<AdminArea, "id">, id?: string) {
  return getData(
    id ? `/areas/${encodeURIComponent(id)}` : "/areas",
    areaSchema,
    {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(input),
    },
  );
}

export async function deleteArea(id: string) {
  await adminApiRequest(`/areas/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function fetchAdminRequests(params: {
  page?: number;
  limit?: number;
  q?: string;
  status?: z.infer<typeof requestStatusSchema>;
  paymentStatus?: z.infer<typeof paymentStatusSchema>;
} = {}) {
  return getPage(
    `/requests?${queryString({
      page: 1,
      limit: 15,
      sortBy: "createdAt",
      order: "desc",
      ...params,
    })}`,
    requestSchema,
  );
}

export async function assignRequest(id: string, operatorId: string) {
  return getData(
      `/requests/${encodeURIComponent(id)}/assign`,
      requestSchema,
      {
        method: "PATCH",
        body: JSON.stringify({ operatorId }),
      },
  );
}

export async function rejectRequest(id: string, reason: string) {
  return getData(
      `/requests/${encodeURIComponent(id)}/reject`,
      requestSchema,
      {
        method: "PATCH",
        body: JSON.stringify({ reason }),
      },
  );
}

const monthlyCountSchema = z.object({
  month: z.string(),
  label: z.string(),
  requests: z.number(),
});
const monthlyRevenueSchema = z.object({
  month: z.string(),
  label: z.string(),
  revenueBdt: z.number(),
});
const monthlyRecyclingSchema = z.object({
  month: z.string(),
  label: z.string(),
  recycledKg: z.number(),
});
const recentRequestSchema = z.object({
  id: z.string(),
  requestNumber: z.string(),
  customerName: z.string(),
  categorySnapshot: z.object({ name: z.string() }),
  quantity: z.number(),
  status: requestStatusSchema,
  totalPrice: z.number(),
  requestedPickupAt: z.string(),
  createdAt: z.string(),
});

const dashboardSchema = z.object({
  totals: z.object({
    customers: z.number(),
    operators: z.number(),
    collectionRequests: z.number(),
    pendingRequests: z.number(),
    scheduledPickups: z.number(),
    completedRequests: z.number(),
    wasteCollectedKg: z.number(),
    recycledWasteKg: z.number(),
    revenueBdt: z.number(),
  }),
  monthlyRequests: z.array(monthlyCountSchema),
  monthlyRevenue: z.array(monthlyRevenueSchema),
  monthlyRecycling: z.array(monthlyRecyclingSchema),
  categoryDistribution: z.array(
    z.object({
      category: z.string(),
      requests: z.number(),
      collectedKg: z.number(),
    }),
  ),
  recyclingStats: z.object({
    recycledWasteKg: z.number(),
    co2SavedKg: z.number(),
    records: z.number(),
  }),
  requestStatusDistribution: z.array(
    z.object({
      status: requestStatusSchema,
      count: z.number(),
    }),
  ),
  recentRequests: z.array(recentRequestSchema),
});

export type AdminDashboardSummary = z.infer<typeof dashboardSchema>;

export async function fetchAdminDashboardSummary() {
  const response = z.object({ data: dashboardSchema }).parse(
    await adminApiRequest("/admin/dashboard/summary"),
  );
  return response.data;
}
