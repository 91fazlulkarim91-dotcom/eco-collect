import type { RequestHandler } from "express";
import type { z } from "zod";
import { asyncHandler } from "../../utils/async-handler.js";
import { sendPage } from "../../utils/list-query.js";
import { serializeRecord } from "../../utils/serialize.js";
import { getValidatedInput } from "../../utils/validated-input.js";
import { getRouteParam } from "../../utils/route-param.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import {
  assignRequestSchema,
  actualWeightsSchema,
  createRequestSchema,
  rejectRequestSchema,
  requestStatusSchema,
  type RequestListInput,
} from "./requests.validation.js";
import {
  assignRequest,
  recordActualWeights,
  changeRequestStatus,
  createRequest,
  getRequest,
  listRequests,
  rejectRequest,
} from "./requests.service.js";

export const listRequestsController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<RequestListInput>(response);
    const result = await listRequests(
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

export const getRequestController: RequestHandler = asyncHandler(
  async (request, response) => {
    const record = await getRequest(
      getRouteParam(request, "id"),
      request.authUser!.id,
      request.authUser!.role,
    );
    response.status(200).json({ data: serializeRecord(record) });
  },
);

export function createRequestController(auth: BetterAuthInstance): RequestHandler {
  return asyncHandler(async (request, response) => {
    const input = getValidatedInput<z.infer<typeof createRequestSchema>>(response);
    const record = await createRequest(auth, request.authUser!.id, input);
    response.status(201).json({ data: serializeRecord(record) });
  });
}

export function assignRequestController(auth: BetterAuthInstance): RequestHandler {
  return asyncHandler(async (request, response) => {
    const input = getValidatedInput<z.infer<typeof assignRequestSchema>>(response);
    const record = await assignRequest(
      auth,
      getRouteParam(request, "id"),
      input.operatorId,
      request.authUser!.id,
    );
    response.status(200).json({ data: serializeRecord(record) });
  });
}

export const recordActualWeightsController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<z.infer<typeof actualWeightsSchema>>(response);
    const record = await recordActualWeights(
      getRouteParam(request, "id"),
      request.authUser!.id,
      input.items,
    );
    response.status(200).json({ data: serializeRecord(record) });
  },
);

export const rejectRequestController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<z.infer<typeof rejectRequestSchema>>(response);
    const record = await rejectRequest(
      getRouteParam(request, "id"),
      request.authUser!.id,
      input.reason,
    );
    response.status(200).json({ data: serializeRecord(record) });
  },
);

export const changeRequestStatusController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<z.infer<typeof requestStatusSchema>>(response);
    const record = await changeRequestStatus(
      getRouteParam(request, "id"),
      request.authUser!.id,
      request.authUser!.role,
      input.status,
      input.note,
    );
    response.status(200).json({ data: serializeRecord(record) });
  },
);
