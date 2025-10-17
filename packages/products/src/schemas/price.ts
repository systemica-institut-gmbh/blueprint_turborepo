import { z } from "zod";

export const createPriceSchema = z.object({
  planId: z.string().min(1),
  currency: z.string().length(3).toUpperCase(),
  price: z.number().positive(),
  extendedPrice: z.number().positive(),
  vat: z.number().min(0).max(100).default(19),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().nullable().optional(),
});

export const updatePriceSchema = createPriceSchema
  .omit({ planId: true })
  .partial();

export type CreatePricePayload = z.infer<typeof createPriceSchema>;
export type UpdatePricePayload = z.infer<typeof updatePriceSchema>;