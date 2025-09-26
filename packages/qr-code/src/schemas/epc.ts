import { z } from "zod";
import { electronicFormatIBAN, isValidIBAN } from "ibantools";

export const validateEpcQrCode = z.object({
  paymentAmount: z
    .number()
    .min(0.01)
    .max(999999999.99)
    .transform((val) => Number(val.toFixed(2))),
  reference: z.string().trim().nonempty().max(140),
  bic: z
    .string()
    .trim()
    .min(8)
    .max(11)
    .transform((val) => val.toUpperCase())
    .refine((val) => /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(val), {
      message: "Invalid BIC",
    }),
  creditorName: z.string().trim().nonempty().max(70),
  iban: z
    .string()
    .trim()
    .nonempty()
    .transform((val) => electronicFormatIBAN(val))
    .refine(
      (val) => {
        if (!val) return false;
        const isValid = isValidIBAN(val);
        return isValid;
      },
      { message: "Invalid IBAN" },
    ),
});

export type ValidateEpcQrCodePayload = z.infer<typeof validateEpcQrCode>;
