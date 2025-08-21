import { describeRoute } from "hono-openapi";
import { validator as zValidator } from "hono-openapi/zod";

import type { App } from "@repo/shared/hono/app";

import { createContactSchema } from "../schemas/contact";
import { createContactService } from "../services/contact";

export const registerContactRoutes = (app: App) => {
  app.use(
    describeRoute({
      tags: ["Contacts"],
    })
  );

  app.post(
    "/",
    describeRoute({ summary: "Create a contact" }),
    zValidator("form", createContactSchema),
    async (c) => {
      const payload = c.req.valid("form");

      const { status, ...rest } = await createContactService(payload);

      c.status(status);
      return c.json(rest);
    }
  );
};
