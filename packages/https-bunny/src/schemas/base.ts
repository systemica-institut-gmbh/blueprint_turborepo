import { z } from "zod";

export const abortSignalSchema = z
  .instanceof(AbortSignal)
  .or(z.undefined())
  .transform((value) => value ?? undefined);

export const requestOptionsSchema = z
  .object({
    signal: abortSignalSchema.optional(),
  })
  .partial()
  .optional()
  .transform((value) => value ?? {});

export type RequestOptionsInput = z.infer<typeof requestOptionsSchema>;
