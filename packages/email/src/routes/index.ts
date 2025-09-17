import type { App } from "@repo/shared/hono/app";
import { describeRoute } from "hono-openapi";
import { emailRoutes } from "./email.routes";
import { brandingRoutes } from "./branding.routes";

/**
 * Registers all email-related routes
 * @param app - The Hono app instance
 */
export const registerEmailRoutes = (app: App) => {
  // Apply email tag to all routes
  app.use(describeRoute({ tags: ["email"] }));

  // Mount email routes
  app.route("", emailRoutes);
  
  // Mount branding routes under /branding path
  app.route("/branding", brandingRoutes);
};
