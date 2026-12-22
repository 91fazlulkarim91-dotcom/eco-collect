import { AppError } from "../../utils/app-error.js";
import { escapeRegex, getListOptions } from "../../utils/list-query.js";
import { Area } from "./area.model.js";
import type { AreaListInput } from "./areas.validation.js";

const areaSorts = ["name", "city", "district", "createdAt"];

export async function listAreas(input: AreaListInput, includeInactive = false) {
  const { page, limit, skip, sort } = getListOptions(
    input,
    areaSorts,
    "name",
    "asc",
  );
  const filter: Record<string, unknown> = {};

  if (!includeInactive) {
    filter.isActive = true;
  } else if (input.isActive !== undefined) {
    filter.isActive = input.isActive === "true";
  }
  if (input.city) filter.city = new RegExp(`^${escapeRegex(input.city)}$`, "i");
  if (input.district) {
    filter.district = new RegExp(`^${escapeRegex(input.district)}$`, "i");
  }
  if (input.q) {
    const search = new RegExp(escapeRegex(input.q), "i");
    filter.$or = [
      { name: search },
      { slug: search },
      { city: search },
      { district: search },
      { postalCodes: search },
    ];
  }

  const [rows, total] = await Promise.all([
    Area.find(filter)
      .sort(sort as Record<string, 1 | -1>)
      .skip(skip)
      .limit(limit)
      .lean(),
    Area.countDocuments(filter),
  ]);
  return { rows, total, page, limit };
}

export async function getArea(id: string, includeInactive = false) {
  const filter: Record<string, unknown> = { _id: id };
  if (!includeInactive) filter.isActive = true;
  const area = await Area.findOne(filter).lean();
  if (!area) {
    throw new AppError(404, "AREA_NOT_FOUND", "Collection area not found.");
  }
  return area;
}

export async function createArea(input: Record<string, unknown>) {
  return Area.create(input);
}

export async function updateArea(id: string, input: Record<string, unknown>) {
  const area = await Area.findByIdAndUpdate(id, input, {
    new: true,
    runValidators: true,
  }).lean();
  if (!area) {
    throw new AppError(404, "AREA_NOT_FOUND", "Collection area not found.");
  }
  return area;
}
