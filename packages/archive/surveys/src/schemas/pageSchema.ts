import { z } from "zod";

export const createSurveyPageSchema = z.object({
  areas: z.array(z.string()).optional(),
  modules: z.array(z.string()).optional(),
  items: z.array(z.string()).optional(),
});

export type ValidatedCreateSurveyPageSchemaType = z.infer<
  typeof createSurveyPageSchema
>;

export const surveyPageIdSchema = z.object({
  surveyId: z.string().min(1),
  pageId: z.string().min(1),
});

export type ValidatedSurveyPageIdSchemaType = z.infer<
  typeof surveyPageIdSchema
>;

export const updateSurveyPageBodySchema = z.object({
  areas: z.array(z.string()).optional(),
  modules: z.array(z.string()).optional(),
  items: z.array(z.string()).optional(),
});

export type ValidatedUpdateSurveyPageBodySchemaType = z.infer<
  typeof updateSurveyPageBodySchema
>;

export const updateSurveyPageParamsSchema = z.object({
  pageId: z.string().min(1),
  surveyId: z.string().min(1),
});

export type ValidatedUpdateSurveyPageParamsSchemaType = z.infer<
  typeof updateSurveyPageParamsSchema
>;

export const getAllSurveyPagesSchema = z.object({
  page: z.string().regex(/^\d+$/, "Page must be a valid number").optional(),
  limit: z.string().regex(/^\d+$/, "Limit must be a valid number").optional(),
});

export type ValidatedgetAllSurveyPagesSchemaType = z.infer<
  typeof getAllSurveyPagesSchema
>;
