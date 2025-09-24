import { z } from "zod";
import {
  invoiceContentVariablesSchema,
  type InvoiceContentVariables,
} from "./documents/invoice";
import {
  creditNoteContentVariablesSchema,
  type CreditNoteContentVariables,
} from "./documents/creditNote";
import {
  paymentReminderContentVariablesSchema,
  type PaymentReminderContentVariables,
} from "./documents/paymentReminder";
import {
  letterContentVariablesSchema,
  type LetterContentVariables,
} from "./documents/letter";

export const contentFileNameSchema = z.enum([
  "invoice",
  "creditNote",
  "paymentReminder",
  "letter",
]);

export type ContentFileName = z.infer<typeof contentFileNameSchema>;

export const TemplateParamsSchema = z.discriminatedUnion("contentFileName", [
  z
    .object({
      contentFileName: z.literal("invoice"),
      contentVariables: invoiceContentVariablesSchema,
    })
    .strict(),
  z
    .object({
      contentFileName: z.literal("creditNote"),
      contentVariables: creditNoteContentVariablesSchema,
    })
    .strict(),
  z
    .object({
      contentFileName: z.literal("paymentReminder"),
      contentVariables: paymentReminderContentVariablesSchema,
    })
    .strict(),
  z
    .object({
      contentFileName: z.literal("letter"),
      contentVariables: letterContentVariablesSchema,
    })
    .strict(),
]);

export type TemplateParams = z.infer<typeof TemplateParamsSchema>;

// Named function
export const parseTemplateParams = (u: unknown) =>
  TemplateParamsSchema.parse(u);

// Variable only schema
export const contentVariablesSchemaByName = {
  invoice: invoiceContentVariablesSchema,
  creditNote: creditNoteContentVariablesSchema,
  paymentReminder: paymentReminderContentVariablesSchema,
  letter: letterContentVariablesSchema,
} as const satisfies Record<ContentFileName, z.ZodTypeAny>;

// Mapped type
export type ContentVariablesByName = {
  invoice: InvoiceContentVariables;
  creditNote: CreditNoteContentVariables;
  paymentReminder: PaymentReminderContentVariables;
  letter: LetterContentVariables;
};
