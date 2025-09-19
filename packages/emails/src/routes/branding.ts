import { type App } from "@repo/shared/hono/app";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";
import { authenticateUser } from "@repo/auth/middlewares";
import { upsertBrandingSchema } from "../schemas/branding";
import {
  getBrandingDocument,
  upsertBrandingForUser,
  deleteBrandingForUser,
} from "../services/branding";

export const registerBrandingRoutes = (app: App) => {
  app.use(describeRoute({ tags: ["email"] }));

  app.get(
    "/branding",
    describeRoute({
      summary: "Get current user's email branding"}),
    authenticateUser({ roles: [-1] }),
    async (c) => {
        const user = c.get("user");
        const { status, ...rest } = await getBrandingDocument(user.userId);

        c.status(status);
        return c.json(rest);
    }
  );

  app.put(
    "/branding",
    describeRoute({
      summary: "Create or update current user's email branding"}),
    authenticateUser({ roles: [-1] }),
    zValidator("json", upsertBrandingSchema),
    async (c) => {
        const user = c.get("user");
        const body = c.req.valid("json");
        const { status, ...rest } = await upsertBrandingForUser(user.userId, body);

        c.status(status);
        return c.json(rest);
      }
  );

  app.delete(
    "/branding",
    describeRoute({
      summary: "Delete current user's email branding"}),
    authenticateUser({ roles: [-1] }),
    async (c) => {
        const user = c.get("user");
        const { status, ...rest } = await deleteBrandingForUser(user.userId);

        c.status(status);
        return c.json(rest);
    }
  );
};