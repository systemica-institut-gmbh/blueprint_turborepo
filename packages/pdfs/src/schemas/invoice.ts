import { z } from "zod";
import {
  documentDetailsSchema,
  shippingDetailsSchema,
  paymentDetailsSchema,
  partySchema,
} from "./shared";
import { nonEmptyString, optionalNonEmptyString } from "@repo/zod-utils/string";
import { nonNegativeInteger } from "@repo/zod-utils/number";
import { moneyRounded } from "@repo/zod-utils/currency";
import { date } from "@repo/zod-utils/date";

const invoiceStatusSchema = z.enum(['pending', 'cancelled', 'paid', 'overdue', 'escalated']);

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
