import { z } from "zod";
import {
  documentDetailsSchema,
  shippingDetailsSchema,
  paymentDetailsSchema,
  partySchema,
} from "../base";
import { nonEmptyString } from "@repo/validation/zod/string";
import { invoiceDetailsSchema } from "./invoice";

export const creditNoteStatusSchema = z.enum(['pending', 'credited']);

const creditNoteDetailsSchema = z
  .object({
    creditNoteStatus: creditNoteStatusSchema,
    creditNoteNumber: nonEmptyString,
  })
  .strict();

export const creditNoteContentVariablesSchema = z
  .object({
    documentDetails: documentDetailsSchema,
    sellerDetails: partySchema,
    buyerDetails: partySchema,
    shippingDetails: shippingDetailsSchema.optional(),
    paymentDetails: paymentDetailsSchema,
    invoiceDetails: invoiceDetailsSchema,
    creditNoteDetails: creditNoteDetailsSchema,
  })
  .strict();

export type CreditNoteContentVariables = z.infer<
  typeof creditNoteContentVariablesSchema
>;
