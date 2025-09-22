import { z } from "zod";
import {
  documentDetailsSchema,
  partySchema,
  paymentDetailsSchema,
} from "./shared";
import { invoiceDetailsSchema } from "./invoice";
import { nonEmptyString, optionalNonEmptyString } from "@repo/zod-utils/string";
import { date } from "@repo/zod-utils/date";
import { nonNegativeInteger } from "@repo/zod-utils/number";
import { moneyRounded } from "@repo/zod-utils/currency";
import { bool } from "@repo/zod-utils/boolean";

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
