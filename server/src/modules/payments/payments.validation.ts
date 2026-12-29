import { z } from "zod";
import { listQuerySchema } from "../../utils/list-query.js";
import { paymentMethods, paymentStatuses } from "./payment.model.js";

export const paymentListSchema = listQuerySchema
  .extend({
    status: z.enum(paymentStatuses).optional(),
    method: z.enum(paymentMethods).optional(),
    from: z.iso.datetime().optional(),
    to: z.iso.datetime().optional(),
  })
  .strict()
  .refine(
    (value) => !value.from || !value.to || new Date(value.from) <= new Date(value.to),
    { path: ["to"], message: "The 'to' date must be on or after the 'from' date." },
  );

export const paymentIdSchema = z
  .object({ id: z.string().regex(/^[\da-f]{24}$/i) })
  .strict();

export const updatePaymentStatusSchema = z
  .object({
    status: z.enum(paymentStatuses),
    method: z.enum(paymentMethods).optional(),
    gatewayReference: z.string().trim().min(1).max(200).optional(),
  })
  .strict();

export const verifyStripePaymentSchema = z
  .object({
    sessionId: z
      .string()
      .trim()
      .regex(/^cs_[A-Za-z0-9_]+$/, "A valid Stripe Checkout sessionId is required."),
  })
  .strict();

export const requestCheckoutSchema = z
  .object({ requestId: z.string().regex(/^[\da-f]{24}$/i) })
  .strict();

export const requestCheckoutVerifySchema = z
  .object({
    sessionId: z
      .string()
      .trim()
      .regex(/^cs_[A-Za-z0-9_]+$/, "A valid Stripe Checkout sessionId is required."),
  })
  .strict();

export type PaymentListInput = z.infer<typeof paymentListSchema>;
export type VerifyStripePaymentInput = z.infer<typeof verifyStripePaymentSchema>;
