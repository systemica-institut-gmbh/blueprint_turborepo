import type { App } from "@repo/shared/hono/app";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";

import { authenticateUser } from "@repo/auth/middlewares";

import {
  createSurveySchema,
  getAllSurveysSchema,
  surveyIdSchema,
  updateSurveySchema,
  createSurveyPageSchema,
  getAllSurveyPagesSchema,
  surveyPageIdSchema,
  updateSurveyPageSchema,
  createAreaSchema,
  getAllAreasSchema,
  areaIdSchema,
  updateAreaSchema,
  createModuleSchema,
  deleteModuleSchema,
  updateModuleSchema,
  getAllModulesSchema,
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
      const user = c.get("user");

      const { status, ...rest } = await getAllSurveysService(query, user);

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
    zValidator("json", updateSurveySchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await updateSurveyService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.delete(
    "/:surveyId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", surveyIdSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await deleteSurveyService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  /* ----------------------------------- PAGE ROUTES--------------------------------- */

  app.get(
    "/:surveyId/pages",
    authenticateUser({ roles: [-1] }),
    zValidator("query", getAllSurveyPagesSchema),
    async (c) => {
      const query = c.req.valid("query");
      const user = c.get("user");

      const { status, ...rest } = await getAllSurveyPagesService(query, user);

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
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await createSurveyPageService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.patch(
    "/:surveyId/pages/:pageId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", updateSurveyPageSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await updateSurveyPageService(payload);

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
    zValidator("query", getAllAreasSchema),
    async (c) => {
      const query = c.req.valid("query");
      const user = c.get("user");

      const { status, ...rest } = await getAllAreasService(query, user);

      c.status(status);
      return c.json(rest);
    }
  );

  app.post(
    "/pages/:pageId/areas",
    authenticateUser({ roles: [-1] }),
    zValidator("json", createAreaSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await createAreaService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  // TODO : need to update this patch api as per the creation of the area (could not complete)
  app.patch(
    "/pages/:pageId/areas/:areaId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", updateAreaSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await updateAreaService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.delete(
    "/pages/:pageId/areas/:areaId",
    authenticateUser({ roles: [-1] }),
    zValidator("json", areaIdSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await deleteAreaService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  /* ------------------------------------MODULE ROUTES--------------------------------- */

  app.get(
    "/modules",
    authenticateUser({ roles: [-1] }),
    zValidator("query", getAllModulesSchema),
    async (c) => {
      const query = c.req.valid("query");
      const user = c.get("user");

      const { status, ...rest } = await getAllModulesService(query, user);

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
