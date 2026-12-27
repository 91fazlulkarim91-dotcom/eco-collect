import type { RequestHandler } from "express";
import type { z } from "zod";
import { asyncHandler } from "../../utils/async-handler.js";
import { sendPage } from "../../utils/list-query.js";
import { serializeRecord } from "../../utils/serialize.js";
import { getValidatedInput } from "../../utils/validated-input.js";
import { getRouteParam } from "../../utils/route-param.js";
import {
  createAreaSchema,
  updateAreaSchema,
  type AreaListInput,
} from "./areas.validation.js";
import {
  createArea,
  deleteArea,
  getArea,
  listAreas,
  updateArea,
} from "./areas.service.js";

export const listActiveAreasController: RequestHandler = asyncHandler(
  async (_request, response) => {
    const input = getValidatedInput<AreaListInput>(response);
    const result = await listAreas(input);
    sendPage(
      response,
      result.rows.map((area) => {
        const record = serializeRecord(area);
        return { ...record, _id: record.id };
      }),
      result.total,
      result.page,
      result.limit,
    );
  },
);

export const listManagedAreasController: RequestHandler = asyncHandler(
  async (_request, response) => {
    const input = getValidatedInput<AreaListInput>(response);
    const result = await listAreas(input, true);
    sendPage(
      response,
      result.rows.map(serializeRecord),
      result.total,
      result.page,
      result.limit,
    );
  },
);

export const getAreaController: RequestHandler = asyncHandler(
  async (request, response) => {
    const includeInactive = request.authUser?.role === "ADMIN";
    const area = await getArea(getRouteParam(request, "id"), includeInactive);
    response.status(200).json({ data: serializeRecord(area) });
  },
);

export const createAreaController: RequestHandler = asyncHandler(
  async (_request, response) => {
    const input = getValidatedInput<z.infer<typeof createAreaSchema>>(response);
    const area = await createArea(input);
    response.status(201).json({ data: serializeRecord(area.toObject()) });
  },
);

export const updateAreaController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<z.infer<typeof updateAreaSchema>>(response);
    const area = await updateArea(getRouteParam(request, "id"), input);
    response.status(200).json({ data: serializeRecord(area) });
  },
);

export const deleteAreaController: RequestHandler = asyncHandler(
  async (request, response) => {
    await deleteArea(getRouteParam(request, "id"));
    response.status(204).end();
  },
);
