import type { RequestHandler } from "express";
import type { z } from "zod";
import { asyncHandler } from "../../utils/async-handler.js";
import { sendPage } from "../../utils/list-query.js";
import { serializeRecord } from "../../utils/serialize.js";
import { getValidatedInput } from "../../utils/validated-input.js";
import { getRouteParam } from "../../utils/route-param.js";
import {
  createRecyclingSchema,
  type RecyclingListInput,
} from "./recycling.validation.js";
import {
  createRecyclingRecord,
  getRecyclingRecord,
  listRecyclingRecords,
} from "./recycling.service.js";

export const listRecyclingController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<RecyclingListInput>(response);
    const result = await listRecyclingRecords(
      request.authUser!.id,
      request.authUser!.role,
      input,
    );
    sendPage(
      response,
      result.rows.map(serializeRecord),
      result.total,
      result.page,
      result.limit,
    );
  },
);

export const getRecyclingController: RequestHandler = asyncHandler(
  async (request, response) => {
    const record = await getRecyclingRecord(
      getRouteParam(request, "id"),
      request.authUser!.id,
      request.authUser!.role,
    );
    response.status(200).json({ data: serializeRecord(record) });
  },
);

export const createRecyclingController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<z.infer<typeof createRecyclingSchema>>(response);
    const record = await createRecyclingRecord(
      request.authUser!.id,
      request.authUser!.role,
      input,
    );
    response.status(201).json({ data: serializeRecord(record) });
  },
);
