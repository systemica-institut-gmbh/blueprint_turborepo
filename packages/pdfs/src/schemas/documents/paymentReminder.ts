import { z } from "zod";
import {
  documentDetailsSchema,
  partySchema,
  paymentDetailsSchema,
} from "../base";
import { invoiceDetailsSchema } from "./invoice";
import {
  nonEmptyString,
  optionalNonEmptyString,
} from "@repo/validation/zod/string";
import { date } from "@repo/validation/zod/date";
import { nonNegativeInteger } from "@repo/validation/zod/number";
import { moneyRounded } from "@repo/validation/zod/currency";
import { bool } from "@repo/validation/zod/boolean";

const paymentReminderStatusSchema = z.enum(["pending", "settled", "waived"]);

const paymentReminderDetailsSchema = z
  .object({
    paymentReminderStatus: paymentReminderStatusSchema,
    paymentReminderNumber: nonEmptyString,
    paymentReminderDate: date,
    paymentReminderTotal: moneyRounded.optional(),
    paymentReminderDueDays: nonNegativeInteger,
    paymentReminderQrCode: optionalNonEmptyString,
    addPaymentReminderCost: bool.default(true),
  })
  .strict();

export const paymentReminderContentVariablesSchema = z
  .object({
    documentDetails: documentDetailsSchema,
    sellerDetails: partySchema,
    buyerDetails: partySchema,
    invoiceDetails: invoiceDetailsSchema,
    paymentDetails: paymentDetailsSchema,
    paymentReminderDetails: paymentReminderDetailsSchema,
  })
  .strict();

export type PaymentReminderContentVariables = z.infer<
  typeof paymentReminderContentVariablesSchema
>;
