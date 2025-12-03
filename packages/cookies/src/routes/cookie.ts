import type { App } from "@repo/hono";
import { describeRoute, resolver, validator as zValidator } from "@repo/hono";

import type { CookieByNamePayload, CookiePayload } from "../schemas/schema";
import {
  cookieByNameSchema,
  cookieConsentResponseSchema,
  cookiePolicyResponseSchema,
  cookieSchema,
  errorResponseSchema,
  successResponseSchema,
} from "../schemas/schema";
import {
  deleteAllCookiesService,
  deleteCookieService,
  getCookiePolicyService,
  getUserCookieConsentService,
  setCookieService,
} from "../services/cookies";

export const registerCookieRoutes = (app: App) => {
  app.use(
    describeRoute({
      tags: ["Cookie"],
    }),
  );

  app.get(
    "/cookie-policy",
    describeRoute({
      summary: "Get cookie policy",
      responses: {
        200: {
          description: "Successful response with cookie policy",
          content: {
            "application/json": {
              schema: resolver(cookiePolicyResponseSchema),
            },
          },
        },
        500: {
          description: "Internal server error",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    async (c) => {
      const { status, ...rest } = await getCookiePolicyService();

      c.status(status);
      return c.json(rest);
    },
  );

  app.delete(
    "/",
    describeRoute({
      summary: "Delete all cookies",
      responses: {
        200: {
          description: "All cookies deleted successfully",
          content: {
            "application/json": {
              schema: resolver(successResponseSchema),
            },
          },
        },
        400: {
          description: "Bad request",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    async (c) => {
      const { status, ...rest } = await deleteAllCookiesService(c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/",
    describeRoute({
      summary: "Set a cookie",
      responses: {
        200: {
          description: "Cookie set successfully",
          content: {
            "application/json": {
              schema: resolver(successResponseSchema),
            },
          },
        },
        400: {
          description: "Invalid request body",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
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
    describeRoute({
      summary: "Get user cookie consent",
      responses: {
        200: {
          description: "User cookie consent retrieved successfully",
          content: {
            "application/json": {
              schema: resolver(cookieConsentResponseSchema),
            },
          },
        },
        404: {
          description: "No cookie consent found",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    async (c) => {
      const { status, ...rest } = await getUserCookieConsentService(c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.delete(
    "/",
    describeRoute({
      summary: "Delete a cookie",
      responses: {
        200: {
          description: "Cookie deleted successfully",
          content: {
            "application/json": {
              schema: resolver(successResponseSchema),
            },
          },
        },
        400: {
          description: "Invalid request body",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
        404: {
          description: "Cookie not found",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    zValidator("json", cookieByNameSchema),
    async (c) => {
      const payload = c.req.valid("json") as CookieByNamePayload;

      const { status, ...rest } = await deleteCookieService(payload, c);

      c.status(status);
      return c.json(rest);
    },
  );
};
