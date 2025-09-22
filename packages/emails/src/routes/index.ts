import type { App } from "@repo/shared/hono/app";
import { describeRoute } from "hono-openapi";
import { registerEmailRoutes as registerEmailApiRoutes } from "./email";
import { registerBrandingRoutes } from "./branding";

/**
 * Registers all email-related routes
 * @param app - The Hono app instance
 */
export const registerEmailRoutes = (app: App) => {
  // Apply email tag to all routes
  app.use(describeRoute({ tags: ["emails"] }));

  // Register email API routes
  registerEmailApiRoutes(app);
  
  // Register branding routes
  registerBrandingRoutes(app);
};