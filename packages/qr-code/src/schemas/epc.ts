import { z } from "@repo/validation";
import { money } from "@repo/validation/zod/currency";
import { iban, bic } from "@repo/validation/zod/bank";
import { nonEmptyString } from "@repo/validation/zod/string";

export const epcQrCodeSchema = z
  .object({
    paymentAmount: money.refine(
      (n: number) => n >= 0.01 && n <= 999_999_999.99,
      {
        message: "Amount must be between 0.01 and 999,999,999.99",
      },
    ),
    reference: nonEmptyString.max(140),
    bic: bic,
    creditorName: nonEmptyString.max(70),
    iban: iban,
  })
  .strict();

export type EpcQrCodePayload = z.infer<typeof epcQrCodeSchema>;
