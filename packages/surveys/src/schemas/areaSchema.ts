import { z } from "zod";

export const createAreaSchema = z.object({
  modules: z.array(z.string()).optional(),
  items: z.array(z.string()).optional(),
});

export type ValidatedCreateAreaSchemaType = z.infer<typeof createAreaSchema>;

export const areaIdSchema = z.object({
  params: z.object({
    pageId: z.string().min(1),
    areaId: z.string().min(1),
  }),
});

export const updateAreaSchema = z.object({
  modules: z.array(z.string()).optional(),
  items: z.array(z.string()).optional(),
});

export type ValidatedUpdateAreaSchemaType = z.infer<typeof updateAreaSchema>;

export const areaParamsSchema = z.object({
  pageId: z.string().min(1),
  areaId: z.string().min(1),
});

export type ValidatedUpdateAreaParamsSchemaType = z.infer<
  typeof areaParamsSchema
>;

export const getAllAreasQuerySchema = z.object({
  page: z.string().regex(/^\d+$/, "Page must be a valid number").optional(),
  limit: z.string().regex(/^\d+$/, "Limit must be a valid number").optional(),
});

export type ValidatedgetAllAreasQuerySchemaType = z.infer<
  typeof getAllAreasQuerySchema
>;

export const getAllAreasParamsSchema = z.object({
  pageId: z.string().min(1),
});

export type ValidatedgetAllAreasParamsSchemaType = z.infer<
  typeof getAllAreasParamsSchema
>;
