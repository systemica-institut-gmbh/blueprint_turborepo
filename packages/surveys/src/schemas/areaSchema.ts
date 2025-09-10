import { z } from "zod";

export const createAreaSchema = z.object({
  params: z.object({
    pageId: z.string().optional(),
  }),
  body: z.object({
    modules: z.array(z.string()).optional(),
    items: z.array(z.string()).optional(),
  }),
});

export const areaIdSchema = z.object({
  params: z.object({
    pageId: z.string().min(1),
    areaId: z.string().min(1),
  }),
});

export const updateAreaSchema = z.object({
  body: z.object({
    modules: z.array(z.string()).optional(),
    items: z.array(z.string()).optional(),
  }),
  params: z.object({
    pageId: z.string().min(1),
    areaId: z.string().min(1),
  }),
});

export const getAllAreasSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/, "Page must be a valid number").optional(),
    limit: z.string().regex(/^\d+$/, "Limit must be a valid number").optional(),
  }),
  params: z.object({
    pageId: z.string().min(1),
  }),
});
