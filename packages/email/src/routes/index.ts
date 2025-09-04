import { describeRoute } from "hono-openapi";
import { validator as zValidator } from "hono-openapi/zod";

import type { App } from "@repo/shared/hono/app";

export const registerEmailRoutes = (app: App) => {
  app.use(
    describeRoute({
      tags: ["email"],
    })
  );

  app.get(
    "/health",
    describeRoute({ summary: "Email service health check" }),
    (c) => c.json({ status: "ok" })
  );
};
