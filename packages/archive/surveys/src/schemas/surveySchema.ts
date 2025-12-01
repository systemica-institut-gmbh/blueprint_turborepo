import { z } from "zod";

export const createSurveySchema = z.object({
  userId: z.string(),
  title: z.string(),
  clientIds: z.array(z.string()),
  pages: z.array(z.string()),
});

export type ValidatedCreateSurveySchemaType = z.infer<
  typeof createSurveySchema
>;

export const surveyIdSchema = z.object({
  surveyId: z.string().min(1),
});

export type ValidatedSurveyIdSchemaType = z.infer<typeof surveyIdSchema>;

export const updateSurveyBodySchema = z.object({
  userId: z.string().optional(),
  title: z.string().optional(),
  clientIds: z.array(z.string()).optional(),
  pages: z.array(z.string()).optional(),
});

export type ValidatedUpdateSurveySchemaType = z.infer<
  typeof updateSurveyBodySchema
>;

export const getAllSurveysSchema = z.object({
  page: z.string().regex(/^\d+$/, "Page must be a valid number").optional(),
  limit: z.string().regex(/^\d+$/, "Limit must be a valid number").optional(),
});

export type ValidatedGetAllSurveysSchemaType = z.infer<
  typeof getAllSurveysSchema
>;
