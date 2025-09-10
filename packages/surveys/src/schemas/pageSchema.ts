import { z } from "zod";

export const createSurveyPageSchema = z.object({
  body: z.object({
    areas: z.array(z.string()).optional(),
    modules: z.array(z.string()).optional(),
    items: z.array(z.string()).optional(),
  }),
  params: z.object({
    surveyId: z.string().min(1),
  }),
});

export const surveyPageIdSchema = z.object({
  params: z.object({
    surveyId: z.string().min(1),
    pageId: z.string().min(1),
  }),
});

export const updateSurveyPageSchema = z.object({
  body: z.object({
    areas: z.array(z.string()).optional(),
    modules: z.array(z.string()).optional(),
    items: z.array(z.string()).optional(),
  }),
  params: z.object({
    pageId: z.string().min(1),
    surveyId: z.string().min(1),
  }),
});

export const getAllSurveyPagesSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/, "Page must be a valid number").optional(),
    limit: z.string().regex(/^\d+$/, "Limit must be a valid number").optional(),
  }),
  params: z.object({
    surveyId: z.string().min(1),
  }),
});
