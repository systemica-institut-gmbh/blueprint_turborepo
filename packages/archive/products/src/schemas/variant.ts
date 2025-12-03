import { z } from "zod";
import { pagination } from "@repo/validation/zod/pagination";
import { nonEmptyString } from "@repo/validation/zod/string";

type UploadableFile = {
  arrayBuffer: () => Promise<ArrayBuffer>;
  type: string;
  size: number;
  name: string;
};

const fileInputSchema = z
  .any()
  .refine(
    (value): value is UploadableFile =>
      Boolean(
        value &&
        typeof value === "object" &&
        typeof (value as UploadableFile).arrayBuffer === "function",
      ),
    { message: "Invalid file" },
  );

const imageArraySchema = z.array(fileInputSchema).max(5).optional();

export const variantIdSchema = z.object({
  variantId: nonEmptyString,
});

export const createVariantSchema = z.object({
  name: nonEmptyString.max(100),
  productId: nonEmptyString,
  attributes: z.record(z.string(), z.unknown()).optional(),
  images: imageArraySchema,
  features: z.array(nonEmptyString).max(20).optional(),
});

export const updateVariantSchema = z.object({
  name: nonEmptyString.max(100).optional(),
  attributes: z.record(z.string(), z.unknown()).optional(),
  images: imageArraySchema,
  features: z.array(nonEmptyString).max(20).optional(),
});

const variantsPagination = pagination({ allowedSort: ["createdAt", "name"] });
const {
  limit: variantLimit,
  offset: variantOffset,
  sort: variantSort,
} = variantsPagination.shape;

export const getVariantsQuerySchema = z.object({
  limit: variantLimit,
  offset: variantOffset,
  sort: variantSort,
  productId: nonEmptyString.optional(),
});

export type CreateVariantPayload = z.infer<typeof createVariantSchema>;
export type UpdateVariantPayload = z.infer<typeof updateVariantSchema>;
export type GetVariantsQueryPayload = z.infer<typeof getVariantsQuerySchema>;
export type VariantIdParams = z.infer<typeof variantIdSchema>;
