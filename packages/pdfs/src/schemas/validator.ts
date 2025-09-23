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

/**
 * Validates template parameters using appropriate Zod schema based on content file name
 * @param contentFileName - The content file name to determine which schema to use
 * @param contentVariables - The content variables to validate
 * @returns Validated content variables with proper typing
 * @throws Error with detailed validation information
 */
export function validateContentVariables(
  contentFileName: ContentFileName,
  contentVariables: unknown
):
  | InvoiceContentVariables
  | CreditNoteContentVariables
  | PaymentReminderContentVariables
  | LetterContentVariables {
  try {
    switch (contentFileName) {
      case "invoice":
        return invoiceContentVariablesSchema.parse(contentVariables);

      case "creditNote":
        return creditNoteContentVariablesSchema.parse(contentVariables);

      case "paymentReminder":
        return paymentReminderContentVariablesSchema.parse(contentVariables);

      case "letter":
        return letterContentVariablesSchema.parse(contentVariables);

      default:
        throw new Error(`Unsupported content file name: ${contentFileName}`);
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorDetails = error.issues.map((err) => ({
        path: err.path.join("."),
        message: err.message,
        code: err.code,
      }));

      throw new Error(
        `Validation failed for ${contentFileName}: ${JSON.stringify(errorDetails, null, 2)}`
      );
    }
    throw error;
  }
}

/**
 * Validates complete template parameters including content file name and variables
 * @param params - Object containing contentFileName and contentVariables
 * @returns Validated template parameters
 * @throws Error if validation fails
 */
export function validateTemplateParams(params: unknown): {
  contentFileName: ContentFileName;
  contentVariables:
    | InvoiceContentVariables
    | CreditNoteContentVariables
    | PaymentReminderContentVariables
    | LetterContentVariables;
} {
  if (!params || typeof params !== "object") {
    throw new Error("Template parameters must be a valid object");
  }

  const paramsObj = params as Record<string, unknown>;

  if (!paramsObj.contentFileName) {
    throw new Error("contentFileName is required");
  }

  if (!paramsObj.contentVariables) {
    throw new Error("contentVariables is required");
  }

  const contentFileName = contentFileNameSchema.parse(
    paramsObj.contentFileName
  );
  const contentVariables = validateContentVariables(
    contentFileName,
    paramsObj.contentVariables
  );

  return {
    contentFileName,
    contentVariables,
  };
}
