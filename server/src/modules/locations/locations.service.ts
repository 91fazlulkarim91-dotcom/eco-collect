import { AppError } from "../../utils/app-error.js";
import { escapeRegex } from "../../utils/list-query.js";
import {
  AdministrativeLocation,
  type AdministrativeLevel,
  type AdministrativeLocationRecord,
} from "./location.model.js";

type PublicLocation = Pick<
  AdministrativeLocationRecord,
  | "code"
  | "level"
  | "name"
  | "nameBn"
  | "slug"
  | "parentCode"
  | "divisionCode"
  | "divisionName"
  | "divisionNameBn"
  | "districtCode"
  | "districtName"
  | "districtNameBn"
  | "upazilaCode"
  | "upazilaName"
  | "upazilaNameBn"
>;

const projection = "code level name nameBn slug parentCode divisionCode divisionName divisionNameBn districtCode districtName districtNameBn upazilaCode upazilaName upazilaNameBn";

async function resolveLocation(level: AdministrativeLevel, value: string) {
  const escaped = escapeRegex(value.trim());
  const location = await AdministrativeLocation.findOne({
    level,
    $or: [
      { code: value.trim().toUpperCase() },
      { name: new RegExp(`^${escaped}$`, "i") },
      { nameBn: value.trim() },
    ],
  }).lean();
  return location;
}

export async function listDivisions(): Promise<PublicLocation[]> {
  return AdministrativeLocation.find({ level: "division" })
    .select(projection)
    .sort({ name: 1 })
    .lean();
}

export async function listDistricts(division: string): Promise<PublicLocation[]> {
  const parent = await resolveLocation("division", division);
  if (!parent) throw new AppError(404, "DIVISION_NOT_FOUND", "Division not found.");
  return AdministrativeLocation.find({ level: "district", parentCode: parent.code })
    .select(projection)
    .sort({ name: 1 })
    .lean();
}

export async function listUpazilas(input: {
  district?: string | undefined;
  division?: string | undefined;
  q?: string | undefined;
}): Promise<PublicLocation[]> {
  const filter: Record<string, unknown> = { level: "upazila" };
  if (input.division) {
    const division = await resolveLocation("division", input.division);
    if (!division) throw new AppError(404, "DIVISION_NOT_FOUND", "Division not found.");
    filter.divisionCode = division.code;
  }
  if (input.district) {
    const district = await resolveLocation("district", input.district);
    if (!district) throw new AppError(404, "DISTRICT_NOT_FOUND", "District not found.");
    if (filter.divisionCode && filter.divisionCode !== district.parentCode) {
      throw new AppError(422, "DISTRICT_DIVISION_MISMATCH", "The district does not belong to the selected division.");
    }
    filter.districtCode = district.code;
  }
  if (input.q) {
    const search = new RegExp(escapeRegex(input.q.trim()), "i");
    filter.$or = [{ upazilaName: search }, { upazilaNameBn: search }];
  }
  return AdministrativeLocation.find(filter)
    .select(projection)
    .sort({ upazilaName: 1 })
    .limit(input.district || input.division ? 1000 : 600)
    .lean();
}

export async function getUpazila(code: string) {
  const location = await AdministrativeLocation.findOne({
    level: "upazila",
    code: code.trim().toUpperCase(),
  }).lean();
  if (!location) throw new AppError(422, "UPAZILA_NOT_FOUND", "The selected Upazila/Thana does not exist.");
  return location;
}
