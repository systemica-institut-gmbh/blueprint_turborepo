import { describeRoute } from "@repo/hono";
import { validator as zValidator } from "@repo/hono";

import type { App } from "@repo/hono";

import { createContactSchema } from "../schemas";
import type { CreateContactPayload } from "../schemas";
import { createContactService } from "../services";

export const registerContactRoutes = (app: App) => {
  app.use(
    describeRoute({
      tags: ["Contacts"],
    }),
  );

  app.post(
    "/",
    describeRoute({ summary: "Create a contact" }),
    zValidator("form", createContactSchema),
    async (c) => {
      const payload = c.req.valid("form") as unknown as CreateContactPayload;

      const { status, ...rest } = await createContactService(payload);

      c.status(status);
      return c.json(rest);
    },
  );
};
