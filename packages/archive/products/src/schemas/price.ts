import { z } from "zod";
import { currencyCode, money } from "@repo/validation/zod/currency";
import { pagination } from "@repo/validation/zod/pagination";
import { nonEmptyString } from "@repo/validation/zod/string";

export const priceIdSchema = z.object({
  priceId: nonEmptyString,
});

export const createPriceSchema = z.object({
  id: nonEmptyString.optional(),
  planId: nonEmptyString,
  currency: currencyCode,
  price: money.refine((n) => n > 0, {
    message: "Price must be positive",
  }),
  extendedPrice: money.refine((n) => n > 0, {
    message: "Extended price must be positive",
  }),
  vat: z.number().min(0).max(100).default(19),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().nullable().optional(),
});

export const updatePriceSchema = createPriceSchema
  .omit({ id: true, planId: true })
  .partial();

const pricesPagination = pagination({
  allowedSort: ["startDate", "createdAt"],
});
const {
  limit: priceLimit,
  offset: priceOffset,
  sort: priceSort,
} = pricesPagination.shape;

export const getPricesQuerySchema = z.object({
  limit: priceLimit,
  offset: priceOffset,
  sort: priceSort,
  planId: nonEmptyString,
  currency: currencyCode.optional(),
});

export const getCurrentPriceQuerySchema = z.object({
  planId: nonEmptyString,
  cycleCount: z.coerce.number().int().min(0).default(0),
  currency: currencyCode.default("EUR"),
});

export type PriceIdParams = z.infer<typeof priceIdSchema>;
export type CreatePricePayload = z.infer<typeof createPriceSchema>;
export type UpdatePricePayload = z.infer<typeof updatePriceSchema>;
export type GetPricesQueryPayload = z.infer<typeof getPricesQuerySchema>;
export type GetCurrentPriceQueryPayload = z.infer<
  typeof getCurrentPriceQuerySchema
>;
