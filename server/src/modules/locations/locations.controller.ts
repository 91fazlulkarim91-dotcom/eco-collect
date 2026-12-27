import type { RequestHandler } from "express";
import { asyncHandler } from "../../utils/async-handler.js";
import { getValidatedInput } from "../../utils/validated-input.js";
import { listDistricts, listDivisions, listUpazilas } from "./locations.service.js";
import type { UpazilasQuery } from "./locations.validation.js";

export const divisionsController: RequestHandler = asyncHandler(async (_request, response) => {
  response.status(200).json({ data: await listDivisions() });
});

export const districtsController: RequestHandler = asyncHandler(async (_request, response) => {
  const input = getValidatedInput<{ division: string }>(response);
  response.status(200).json({ data: await listDistricts(input.division) });
});

export const upazilasController: RequestHandler = asyncHandler(async (_request, response) => {
  const input = getValidatedInput<UpazilasQuery>(response);
  response.status(200).json({ data: await listUpazilas(input) });
});
