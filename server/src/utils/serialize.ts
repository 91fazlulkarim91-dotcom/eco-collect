import { AppError } from "./app-error.js";

export function serializeRecord<
  T extends { _id: unknown; __v?: unknown },
>(record: T): Omit<T, "_id" | "__v"> & { id: string } {
  const data = Object.fromEntries(
    Object.entries(record).filter(([key]) => key !== "_id" && key !== "__v"),
  ) as Omit<T, "_id" | "__v">;
  return { ...data, id: String(record._id) };
}

export function parseObjectId(value: string, field = "id"): string {
  if (!/^[\da-f]{24}$/i.test(value)) {
    throw new AppError(400, "INVALID_ID", `The ${field} must be a MongoDB object ID.`);
  }

  return value;
}
