import type { App } from "@repo/hono";
import { zValidator } from "@hono/zod-validator";
import type { CookiePayload, CookieByNamePayload } from "../schemas/schema";
import { describeRoute } from "hono-openapi";

import { cookieSchema, cookieByNameSchema } from "../schemas/schema";

import {
  deleteAllCookiesService,
  deleteCookieService,
  getCookiePolicyService,
  getUserCookieConsentService,
  setCookieService,
} from "../services/service";

export const registerCookieRoutes = (app: App) => {
  app.use(
    describeRoute({
      tags: ["Cookie"],
    }),
  );

  app.get(
    "/cookie-policy",
    describeRoute({ summary: "Get cookie policy" }),
    async (c) => {
      const { status, ...rest } = await getCookiePolicyService();

      c.status(status);
      return c.json(rest);
    },
  );

  app.delete(
    "/",
    describeRoute({ summary: "Delete all cookies" }),
    async (c) => {
      const { status, ...rest } = await deleteAllCookiesService(c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/",
    describeRoute({ summary: "Set a cookie" }),
    zValidator("json", cookieSchema),
    async (c) => {
      const payload = c.req.valid("json") as CookiePayload;

      const { status, ...rest } = await setCookieService(payload, c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.get(
    "/",
    describeRoute({ summary: "Get user cookie consent" }),
    async (c) => {
      const { status, ...rest } = await getUserCookieConsentService(c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.delete(
    "/",
    describeRoute({ summary: "Delete a cookie" }),
    zValidator("json", cookieByNameSchema),
    async (c) => {
      const payload = c.req.valid("json") as CookieByNamePayload;

      const { status, ...rest } = await deleteCookieService(payload, c);

      c.status(status);
      return c.json(rest);
    },
  );
};
