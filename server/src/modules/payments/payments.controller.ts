import type { RequestHandler } from "express";
import type { z } from "zod";
import { asyncHandler } from "../../utils/async-handler.js";
import { sendPage } from "../../utils/list-query.js";
import { serializeRecord } from "../../utils/serialize.js";
import { getValidatedInput } from "../../utils/validated-input.js";
import { getRouteParam } from "../../utils/route-param.js";
import {
  updatePaymentStatusSchema,
  requestCheckoutSchema,
  type PaymentListInput,
  type VerifyStripePaymentInput,
} from "./payments.validation.js";
import {
  getPayment,
  listPayments,
  createRequestCheckout,
  updatePaymentStatus,
  verifyStripePayment,
} from "./payments.service.js";

export const listPaymentsController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<PaymentListInput>(response);
    const result = await listPayments(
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

export const getPaymentController: RequestHandler = asyncHandler(
  async (request, response) => {
    const payment = await getPayment(
      getRouteParam(request, "id"),
      request.authUser!.id,
      request.authUser!.role,
    );
    response.status(200).json({ data: serializeRecord(payment) });
  },
);

export const updatePaymentStatusController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<z.infer<typeof updatePaymentStatusSchema>>(response);
    const payment = await updatePaymentStatus(
      getRouteParam(request, "id"),
      request.authUser!.id,
      input,
    );
    response.status(200).json({ data: serializeRecord(payment) });
  },
);

export const verifyStripePaymentController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<VerifyStripePaymentInput>(response);
    const result = await verifyStripePayment(
      request.authUser!.id,
      input.sessionId,
    );

    response.status(200).json({ data: result });
  },
);

export const createRequestCheckoutController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<z.infer<typeof requestCheckoutSchema>>(response);
    const result = await createRequestCheckout(
      request.authUser!.id,
      input.requestId,
    );
    response.status(201).json({ data: result });
  },
);
