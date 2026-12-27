import { AppError } from "../../utils/app-error.js";
import { escapeRegex, getListOptions } from "../../utils/list-query.js";
import { Area } from "./area.model.js";
import type { AreaListInput } from "./areas.validation.js";
import { CollectionRequest } from "../requests/request.model.js";
import { AdministrativeLocation } from "../locations/location.model.js";
import { getUpazila } from "../locations/locations.service.js";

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
      { nameBn: search },
      { upazilaNameBn: search },
      { slug: search },
      { city: search },
      { district: search },
      { districtBn: search },
      { postalCodes: search },
    ];
  }
  const locationFilters: Record<string, unknown>[] = [];
  if (input.districtCode) {
    const district = await AdministrativeLocation.findOne({ level: "district", code: input.districtCode.toUpperCase() }).lean();
    if (!district) throw new AppError(404, "DISTRICT_NOT_FOUND", "District not found.");
    locationFilters.push({
      $or: [
        { districtCode: district.code },
        { district: new RegExp(`^${escapeRegex(district.name)}$`, "i") },
        { district: district.nameBn },
      ],
    });
  }
  if (input.divisionCode) {
    const division = await AdministrativeLocation.findOne({ level: "division", code: input.divisionCode.toUpperCase() }).lean();
    if (!division) throw new AppError(404, "DIVISION_NOT_FOUND", "Division not found.");
    const districts = await AdministrativeLocation.find({ level: "district", parentCode: division.code }).select("code name nameBn").lean();
    const districtCodes = districts.map((district) => district.code);
    const districtNames = districts.flatMap((district) => [district.name, district.nameBn]);
    locationFilters.push({
      $or: [
        { divisionCode: division.code },
        { districtCode: { $in: districtCodes } },
        { district: { $in: districtNames } },
      ],
    });
  }
  if (locationFilters.length) filter.$and = locationFilters;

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
  if (typeof input.upazilaCode === "string") {
    const location = await getUpazila(input.upazilaCode);
    input = {
      ...input,
      name: location.upazilaName,
      slug: `upazila-${location.upazilaCode?.toLowerCase()}`,
      city: location.divisionName,
      division: location.divisionName,
      divisionCode: location.divisionCode,
      district: location.districtName,
      districtBn: location.districtNameBn,
      districtCode: location.districtCode,
      upazila: location.upazilaName,
      nameBn: location.upazilaNameBn,
      upazilaNameBn: location.upazilaNameBn,
      isActive: input.isActive === true,
    };
  }
  return Area.create(input);
}

export async function updateArea(id: string, input: Record<string, unknown>) {
  if (typeof input.upazilaCode === "string") {
    const location = await getUpazila(input.upazilaCode);
    input = {
      ...input,
      name: location.upazilaName,
      slug: `upazila-${location.upazilaCode?.toLowerCase()}`,
      city: location.divisionName,
      division: location.divisionName,
      divisionCode: location.divisionCode,
      district: location.districtName,
      districtBn: location.districtNameBn,
      districtCode: location.districtCode,
      upazila: location.upazilaName,
      nameBn: location.upazilaNameBn,
      upazilaNameBn: location.upazilaNameBn,
    };
  }
  const area = await Area.findByIdAndUpdate(id, input, {
    new: true,
    runValidators: true,
  }).lean();
  if (!area) {
    throw new AppError(404, "AREA_NOT_FOUND", "Collection area not found.");
  }
  return area;
}

export async function deleteArea(id: string) {
  const used = await CollectionRequest.exists({ areaId: id });
  if (used) {
    throw new AppError(
      409,
      "AREA_IN_USE",
      "Areas used by collection requests cannot be deleted. Deactivate the area to stop new requests.",
    );
  }
  const area = await Area.findByIdAndDelete(id).lean();
  if (!area) {
    throw new AppError(404, "AREA_NOT_FOUND", "Collection area not found.");
  }
  return area;
}
