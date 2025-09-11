import { z } from "zod";

export const createModuleSchema = z.object({
  items: z.array(z.string()),
  pageId: z.string().optional(),
  areaId: z.string().optional(),
});

export type ValidatedCreateModuleSchemaType = z.infer<
  typeof createModuleSchema
>;

export const moduleIdSchema = z.object({
  moduleId: z.string().min(1),
});

export type ValidatedModuleIdSchemaType = z.infer<typeof moduleIdSchema>;

export const updateModuleSchema = z.object({
  moduleId: z.string().min(1),
  pageId: z.string().optional(),
  areaId: z.string().optional(),
  items: z.array(z.string()).optional(),
});

export type ValidatedUpdateModuleSchemaType = z.infer<
  typeof updateModuleSchema
>;

export const getAllModulesQuerySchema = z.object({
  page: z.string().regex(/^\d+$/, "Page must be a valid number").optional(),
  limit: z.string().regex(/^\d+$/, "Limit must be a valid number").optional(),
});

export type ValidatedGetAllModulesQuerySchemaType = z.infer<
  typeof getAllModulesQuerySchema
>;

export const getAllModulesParamsSchema = z.object({
  pageId: z.string().min(1),
  areaId: z.string().min(1),
});

export type ValidatedGetAllModulesParamsSchemaType = z.infer<
  typeof getAllModulesParamsSchema
>;

export const deleteModuleSchema = z.object({
  moduleId: z.string().min(1),
  pageId: z.string().optional(),
  areaId: z.string().optional(),
});

export type ValidatedDeleteModuleSchemaType = z.infer<
  typeof deleteModuleSchema
>;
