import type { App } from "@repo/shared/hono/app";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";

import { authenticateUser } from "@repo/auth/middlewares";

import {
  createSurveySchema,
  getAllSurveysSchema,
  surveyIdSchema,
  updateSurveyBodySchema,
  createSurveyPageSchema,
  getAllSurveyPagesSchema,
  surveyPageIdSchema,
  createAreaSchema,
  updateAreaSchema,
  createModuleSchema,
  deleteModuleSchema,
  updateModuleSchema,
  updateSurveyPageParamsSchema,
  getAllAreasQuerySchema,
  getAllAreasParamsSchema,
  areaParamsSchema,
  updateSurveyPageBodySchema,
  getAllModulesQuerySchema,
  getAllModulesParamsSchema,
} from "../schemas";

import {
  getAllSurveysService,
  getSurveyByIdService,
  createSurveyService,
  updateSurveyService,
  deleteSurveyService,
  getAllSurveyPagesService,
  getSurveyPageByByIdService,
  createSurveyPageService,
  updateSurveyPageService,
  deleteSurveyPageService,
  getAllAreasService,
  createAreaService,
  updateAreaService,
  deleteAreaService,
  getAllModulesService,
  createModuleService,
  updateModuleService,
  deleteModuleService,
} from "../services";

export const registerSurveysRoutes = (app: App) => {
  app.use(describeRoute({ tags: ["Survey"] }));

  app.get(
    "/",
    authenticateUser({ roles: [-1] }),
    zValidator("query", getAllSurveysSchema),
    async (c) => {
      const query = c.req.valid("query");

      const { status, ...rest } = await getAllSurveysService(query);

      c.status(status);
      return c.json(rest);
    }
  );

  app.get(
    "/:surveyId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", surveyIdSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await getSurveyByIdService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.post(
    "/",
    authenticateUser({ roles: [-1] }),
    zValidator("json", createSurveySchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await createSurveyService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.patch(
    "/:surveyId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", updateSurveyBodySchema),
    zValidator("param", surveyIdSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const { surveyId } = c.req.valid("param");

      const { status, ...rest } = await updateSurveyService(surveyId, payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.delete(
    "/:surveyId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", surveyIdSchema),
    async (c) => {
      const { surveyId } = c.req.valid("json");

      const { status, ...rest } = await deleteSurveyService(surveyId);

      c.status(status);
      return c.json(rest);
    }
  );

  /* ----------------------------------- PAGE ROUTES--------------------------------- */

  app.get(
    "/:surveyId/pages",
    authenticateUser({ roles: [-1] }),
    zValidator("query", getAllSurveyPagesSchema),
    zValidator("param", surveyIdSchema),
    async (c) => {
      const query = c.req.valid("query");
      const { surveyId } = c.req.valid("param");

      const { status, ...rest } = await getAllSurveyPagesService(
        surveyId,
        query
      );

      c.status(status);
      return c.json(rest);
    }
  );

  app.get(
    "/:surveyId/pages/:pageId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", surveyPageIdSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await getSurveyPageByByIdService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.post(
    "/:surveyId/pages",
    authenticateUser({ roles: [-1] }),
    zValidator("json", createSurveyPageSchema),
    zValidator("param", surveyIdSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const { surveyId } = c.req.valid("param");

      const { status, ...rest } = await createSurveyPageService(
        surveyId,
        payload
      );

      c.status(status);
      return c.json(rest);
    }
  );

  app.patch(
    "/:surveyId/pages/:pageId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", updateSurveyPageBodySchema),
    zValidator("param", updateSurveyPageParamsSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const { surveyId, pageId } = c.req.valid("param");

      const { status, ...rest } = await updateSurveyPageService(
        surveyId,
        pageId,
        payload
      );

      c.status(status);
      return c.json(rest);
    }
  );

  app.delete(
    "/:surveyId/pages/:pageId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", surveyPageIdSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await deleteSurveyPageService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  /* -----------------------------------AREA ROUTES--------------------------------- */

  app.get(
    "/pages/:pageId/areas",
    authenticateUser({ roles: [-1] }),
    zValidator("query", getAllAreasQuerySchema),
    zValidator("param", getAllAreasParamsSchema),
    async (c) => {
      const query = c.req.valid("query");
      const { pageId } = c.req.valid("param");

      const { status, ...rest } = await getAllAreasService(pageId, query);

      c.status(status);
      return c.json(rest);
    }
  );

  app.post(
    "/pages/:pageId/areas",
    authenticateUser({ roles: [-1] }),
    zValidator("json", createAreaSchema),
    zValidator("param", getAllAreasParamsSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const { pageId } = c.req.valid("param");

      const { status, ...rest } = await createAreaService(payload, pageId);

      c.status(status);
      return c.json(rest);
    }
  );

  // TODO : need to update this patch api as per the creation of the area (could not complete)
  app.patch(
    "/pages/:pageId/areas/:areaId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", updateAreaSchema),
    zValidator("param", areaParamsSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const { pageId, areaId } = c.req.valid("param");

      const { status, ...rest } = await updateAreaService(
        pageId,
        areaId,
        payload
      );

      c.status(status);
      return c.json(rest);
    }
  );

  app.delete(
    "/pages/:pageId/areas/:areaId",
    authenticateUser({ roles: [-1] }),
    zValidator("param", areaParamsSchema),
    async (c) => {
      const { pageId, areaId } = c.req.valid("param");

      const { status, ...rest } = await deleteAreaService(pageId, areaId);

      c.status(status);
      return c.json(rest);
    }
  );

  /* ------------------------------------MODULE ROUTES--------------------------------- */

  app.get(
    "/modules",
    authenticateUser({ roles: [-1] }),
    zValidator("query", getAllModulesQuerySchema),
    zValidator("param", getAllModulesParamsSchema),
    async (c) => {
      const query = c.req.valid("query");
      const { pageId, areaId } = c.req.valid("param");
      const { status, ...rest } = await getAllModulesService(
        query,
        pageId,
        areaId
      );

      c.status(status);
      return c.json(rest);
    }
  );

  app.post(
    "/modules",
    authenticateUser({ roles: [-1] }),
    zValidator("json", createModuleSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await createModuleService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.patch(
    "/modules/:moduleId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", updateModuleSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await updateModuleService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.delete(
    "/modules/:moduleId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", deleteModuleSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await deleteModuleService(payload);

      c.status(status);
      return c.json(rest);
    }
  );
};
