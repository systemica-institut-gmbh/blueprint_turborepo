import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  variantAttributeSchema: z.record(z.any()).optional(),
  // Removed: images, features (moved to Variant)
});

export const updateProductSchema = createProductSchema.partial();

export type CreateProductPayload = z.infer<typeof createProductSchema>;
export type UpdateProductPayload = z.infer<typeof updateProductSchema>;