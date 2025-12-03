import { z } from "zod";
import { pagination } from "@repo/validation/zod/pagination";
import { nonEmptyString } from "@repo/validation/zod/string";

const idValueSchema = nonEmptyString;
const productsPagination = pagination({ allowedSort: ["createdAt", "name"] });
const { limit, offset, sort } = productsPagination.shape;

export const productIdSchema = z.object({
  productId: idValueSchema,
});

export const createProductSchema = z.object({
  name: nonEmptyString.max(100),
  description: z.string().max(500).optional(),
  variantAttributeSchema: z.record(z.string(), z.unknown()).optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const getProductsQuerySchema = z.object({
  limit,
  offset,
  sort,
  filter: nonEmptyString.optional(),
});

export type CreateProductPayload = z.infer<typeof createProductSchema>;
export type UpdateProductPayload = z.infer<typeof updateProductSchema>;
export type GetProductsQueryPayload = z.infer<typeof getProductsQuerySchema>;
export type ProductIdParams = z.infer<typeof productIdSchema>;
