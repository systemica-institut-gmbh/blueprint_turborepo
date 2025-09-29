import { z } from "zod";
import {
  documentDetailsSchema,
  shippingDetailsSchema,
  paymentDetailsSchema,
  partySchema,
} from "../base";
import {
  nonEmptyString,
  optionalNonEmptyString,
} from "@repo/validation/zod/string";
import { nonNegativeInteger } from "@repo/validation/zod/number";
import { moneyRounded } from "@repo/validation/zod/currency";
import { date } from "@repo/validation/zod/date";

const invoiceStatusSchema = z.enum([
  "pending",
  "cancelled",
  "paid",
  "overdue",
  "escalated",
]);

export const invoiceDetailsSchema = z
  .object({
    invoiceStatus: invoiceStatusSchema.optional(),
    invoiceNumber: nonEmptyString,
    invoiceDate: date,
    invoiceTotal: moneyRounded.optional(),
    invoiceDueDays: nonNegativeInteger,
    clientNumber: optionalNonEmptyString,
    orderNumber: optionalNonEmptyString,
  })
  .strict();

export const invoiceContentVariablesSchema = z
  .object({
    documentDetails: documentDetailsSchema,
    sellerDetails: partySchema,
    buyerDetails: partySchema,
    shippingDetails: shippingDetailsSchema.optional(),
    paymentDetails: paymentDetailsSchema,
    invoiceDetails: invoiceDetailsSchema,
  })
  .strict();

export type InvoiceContentVariables = z.infer<
  typeof invoiceContentVariablesSchema
>;
