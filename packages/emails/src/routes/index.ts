import type { App } from "@repo/shared/hono/app";
import { describeRoute } from "hono-openapi";
import { registerEmailRoutes as registerEmailApiRoutes } from "./email.routes";
// import {emailRoutes} from "./email.routes";
import { registerBrandingRoutes } from "./branding.routes";

/**
 * Registers all email-related routes
 * @param app - The Hono app instance
 */
export const registerEmailRoutes = (app: App) => {
  // Apply email tag to all routes
  app.use(describeRoute({ tags: ["email"] }));

  // Register email API routes
  registerEmailApiRoutes(app);
  // app.route("", emailRoutes);

  
  // Register branding routes
  registerBrandingRoutes(app);
};