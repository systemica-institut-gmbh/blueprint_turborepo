import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";

import app from "@repo/shared/hono/app";

import { setCookieSchema, deleteCookieSchema } from "../schemas/cookieSchema";

import {
  deleteAllCookiesService,
  deleteCookieService,
  getCookiePolicyService,
  getUserCookieConsentService,
  setCookieService,
} from "../services/cookie";

app.get(
  "/cookie-policy",
  describeRoute({ tags: ["Cookie"], summary: "Get cookie policy" }),
  async (c) => {
    const { status, ...rest } = await getCookiePolicyService();
    return c.json(rest, status);
  }
);

app.delete(
  "/",
  describeRoute({ tags: ["Cookie"], summary: "Delete all cookies" }),
  async (c) => {
    const { status, ...rest } = await deleteAllCookiesService(c);
    return c.json(rest, status);
  }
);

app.post(
  "/",
  describeRoute({ tags: ["Cookie"], summary: "Set a cookie" }),
  zValidator("json", setCookieSchema),
  async (c) => {
    const payload = c.req.valid("json").input;

    const { status, ...rest } = await setCookieService(payload, c);
    return c.json(rest, status);
  }
);

app.get(
  "/",
  describeRoute({ tags: ["Cookie"], summary: "Get user cookie consent" }),
  async (c) => {
    const { status, ...rest } = await getUserCookieConsentService(c);
    return c.json(rest, status);
  }
);

app.delete(
  "/",
  describeRoute({ tags: ["Cookie"], summary: "Delete a cookie" }),
  zValidator("json", deleteCookieSchema),
  async (c) => {
    const payload = c.req.valid("json");

    const { status, ...rest } = await deleteCookieService(payload, c);
    return c.json(rest, status);
  }
);

export default app;
