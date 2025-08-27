import { z } from "zod";

export const validateEpcQrCode = z.object({
  paymentAmount: z
    .number()
    .gt(0)
    .max(999999999.99)
    .transform((val) => Number(val.toFixed(2))),
  reference: z.string().nonempty().max(140),
  bic: z
    .string()
    .min(8)
    .max(11)
    .transform((val) => val.toUpperCase()),
  creditorName: z.string().max(70),
  iban: z
    .string()
    .nonempty()
    .transform((val) => val.toUpperCase().replace(/\s/g, "")),
});

export type ValidateEpcQrCodeParams = z.infer<typeof validateEpcQrCode>;
