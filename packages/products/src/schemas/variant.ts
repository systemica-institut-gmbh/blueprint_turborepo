import { z } from "zod";

export const createVariantSchema = z.object({
  name: z.string().min(1).max(100),
  productId: z.string().min(1),
  attributes: z.record(z.any()).optional(),
  // FIXED: Images validation using refine approach (similar to user schemas)
  images: z
    .array(
      z
        .any()
        .refine(
          (v) =>
            v &&
            typeof v === "object" &&
            typeof (v as any).arrayBuffer === "function",
          {
            message: "Invalid file",
          }
        )
    )
    .max(5)
    .optional(),
  features: z.array(z.string()).max(20).optional(),
});

export const updateVariantSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  attributes: z.record(z.any()).optional(),
  // FIXED: Same approach for update
  images: z
    .array(
      z
        .any()
        .refine(
          (v) =>
            v &&
            typeof v === "object" &&
            typeof (v as any).arrayBuffer === "function",
          {
            message: "Invalid file",
          }
        )
    )
    .max(5)
    .optional(),
  features: z.array(z.string()).max(20).optional(),
});

export type CreateVariantPayload = z.infer<typeof createVariantSchema>;
export type UpdateVariantPayload = z.infer<typeof updateVariantSchema>;