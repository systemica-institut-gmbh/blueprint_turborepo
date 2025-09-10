import { z } from "zod";

export const createModuleSchema = z.object({
  body: z.object({
    items: z.array(z.string()),
    pageId: z.string().optional(),
    areaId: z.string().optional(),
  }),
});

export const deleteModuleSchema = z.object({
  params: z.object({
    moduleId: z.string().min(1),
  }),
});

export const updateModuleSchema = z.object({
  params: z.object({
    moduleId: z.string().min(1),
  }),
  body: z.object({
    pageId: z.string().optional(),
    areaId: z.string().optional(),
    items: z.array(z.string()).optional(),
  }),
});

export const getAllModulesSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/, "Page must be a valid number").optional(),
    limit: z.string().regex(/^\d+$/, "Limit must be a valid number").optional(),
  }),
  params: z.object({
    pageId: z.string().min(1),
    areaId: z.string().min(1),
  }),
});
