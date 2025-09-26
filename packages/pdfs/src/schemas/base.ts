import { z } from "zod";
import {
  optionalNonEmptyString,
  nonEmptyString,
  stringOrStringArray,
} from "@repo/validation/zod/string";
import { postalCodeDach } from "@repo/validation/zod/postalCode";
import { base64Image } from "@repo/validation/zod/base64";
import { currencyCode, moneyRounded } from "@repo/validation/zod/currency";
import { positiveInteger } from "@repo/validation/zod/number";
import { percent0to100 } from "@repo/validation/zod/percentage";
import { bankTransfer } from "@repo/validation/zod/bank";

export const partySchema = z
  .object({
    company: optionalNonEmptyString,
    firstname: optionalNonEmptyString,
    surname: optionalNonEmptyString,
    streetAddress: nonEmptyString,
    postalCode: nonEmptyString,
    city: nonEmptyString,
    country: optionalNonEmptyString,
    vatId: optionalNonEmptyString,
  })
  .strict()
  .refine((v) => !!v.company || (!!v.firstname && !!v.surname), {
    path: ["company"],
    message: "Provide either company or both firstname and surname.",
  })
  .superRefine((v, ctx) => {
    if (v.country) {
      const postalSchema = postalCodeDach(v.country);
      const result = postalSchema.safeParse(v.postalCode);
      if (!result.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["postalCode"],
          message: "Invalid postal code for the specified country.",
        });
      }
    }
  });

export const documentDetailsSchema = z
  .object({
    logoUrl: base64Image,
    contact: stringOrStringArray.optional(),
    qrCode: base64Image.optional(),
  })
  .strict();

export const shippingDetailsSchema = z
  .object({
    company: optionalNonEmptyString,
    firstname: optionalNonEmptyString,
    surname: optionalNonEmptyString,
    streetAddress: nonEmptyString,
    postalCode: nonEmptyString,
    city: nonEmptyString,
    country: optionalNonEmptyString,
  })
  .strict()
  .refine((v) => !!v.company || (!!v.firstname && !!v.surname), {
    path: ["company"],
    message: "Provide either company or both firstname and surname.",
  })
  .superRefine((v, ctx) => {
    if (v.country) {
      const schema = postalCodeDach(v.country);
      const ok = schema.safeParse(v.postalCode).success;
      if (!ok) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["postalCode"],
          message: "Invalid postal code for the specified country.",
        });
      }
    }
  });

export const paymentProcessorSchema = z.enum(["mollie", "inhouse"]);

export const paymentMethodSchema = z.enum([
  "bank_transfer",
  "credit_card",
  "direct_debit",
]);

export const paymentLineItemSchema = z
  .object({
    description: nonEmptyString,
    quantity: positiveInteger,              // >= 1
    unitPriceIncludingVat: moneyRounded,    // 2 decimals
    discount: percent0to100,                // 0..100
    vatRate: percent0to100,                 // 0..100
    totalIncludingVat: moneyRounded,        // 2 decimals
  })
  .strict();

export const paymentLineItemsSchema = z.array(paymentLineItemSchema);

export const bankTransferSchema = bankTransfer({ requireBic: true });

export const paymentDetailsSchema = z
  .object({
    paymentProcessor: paymentProcessorSchema.optional(),
    paymentMethod: paymentMethodSchema.optional(),
    currency: currencyCode.optional(),
    lineItems: paymentLineItemsSchema.optional(),
    bankTransfer: bankTransferSchema.optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.paymentMethod === "bank_transfer" && !v.bankTransfer) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["bankTransfer"],
        message:
          "bankTransfer details are required when paymentMethod is bank_transfer.",
      });
    }
  });


export type PartyDetails = z.infer<typeof partySchema>;
export type ShippingDetails = z.infer<typeof shippingDetailsSchema>;
export type DocumentDetails = z.infer<typeof documentDetailsSchema>;
export type PaymentDetails = z.infer<typeof paymentDetailsSchema>;