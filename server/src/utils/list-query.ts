import { z } from "zod";
import { AppError } from "./app-error.js";

export const listQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    q: z.string().trim().min(1).max(100).optional(),
    sortBy: z.string().trim().min(1).max(40).optional(),
    order: z.enum(["asc", "desc"]).optional(),
  })
  .strict();

export type ListQuery = z.infer<typeof listQuerySchema>;

export function getListOptions(
  input: ListQuery,
  allowedSorts: readonly string[],
  defaultSort: string,
  defaultOrder: "asc" | "desc" = "desc",
) {
  const sortBy = input.sortBy ?? defaultSort;

  if (!allowedSorts.includes(sortBy)) {
    throw new AppError(400, "INVALID_SORT", "The requested sort field is not supported.");
  }

  const direction: 1 | -1 =
    (input.order ?? defaultOrder) === "asc" ? 1 : -1;

  return {
    page: input.page,
    limit: input.limit,
    skip: (input.page - 1) * input.limit,
    sort: { [sortBy]: direction, _id: direction },
  };
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function sendPage<T>(
  response: { status: (code: number) => { json: (body: unknown) => unknown } },
  rows: T[],
  total: number,
  page: number,
  limit: number,
): void {
  response.status(200).json({
    data: rows,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}
