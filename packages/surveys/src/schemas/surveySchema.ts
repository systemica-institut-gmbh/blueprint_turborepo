import { z } from "zod";

export const createSurveySchema = z.object({
  body: z.object({
    userId: z.string(),
    title: z.string(),
    clientIds: z.array(z.string()),
    pages: z.array(z.string()),
  }),
});

export const surveyIdSchema = z.object({
  params: z.object({
    surveyId: z.string().min(1),
  }),
});

export const updateSurveySchema = z.object({
  params: z.object({
    surveyId: z.string().min(1),
  }),
  body: z.object({
    userId: z.string().optional(),
    title: z.string().optional(),
    clientIds: z.array(z.string()).optional(),
    pages: z.array(z.string()).optional(),
  }),
});

export const getAllSurveysSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/, "Page must be a valid number").optional(),
    limit: z.string().regex(/^\d+$/, "Limit must be a valid number").optional(),
  }),
});
