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
  page: z.coerce.string().default("1"),
  limit: z.coerce.string().default("10"),
  pageId: z.string().optional(),
  areaId: z.string().optional(),
});

export type ValidatedGetAllModulesQuerySchemaType = z.infer<
  typeof getAllModulesQuerySchema
>;

// No route params for GET /modules. Keep validator but allow empty params.
// Remove param requirements entirely for GET /modules (no path params)
export const getAllModulesParamsSchema = z.undefined();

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
