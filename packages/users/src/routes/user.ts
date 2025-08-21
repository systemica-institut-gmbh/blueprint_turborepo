import { describeRoute } from "hono-openapi";
import type { App } from "@repo/shared/hono/app";
import { validator as zValidator } from "hono-openapi/zod";
import { requireRole } from "@repo/auth/middlewares/auth";

import {
  getAllUsersSchema,
  userIdSchema,
  updateUserSchema,
  handleUserAccountLockSchema,
  handleUserSendEmailSchema,
} from "../schemas/user";
import {
  getAllUsersService,
  getByIdService,
  handleUserAccountLockService,
  handleUserSendEmailService,
  handleUserSoftDeleteService,
  updateUserDetailsServices,
} from "../services/user";

export const registerUsersRoutes = (app: App) => {
  app.use(describeRoute({ tags: ["User"] }));

  /* User Routes */
  app.get(
    "/",
    zValidator("json", getAllUsersSchema),
    requireRole([1, 2]),
    async (c) => {
      const payload = c.req.valid("json");
      const { status, ...rest } = await getAllUsersService(payload);
      return c.json(rest, status);
    }
  );

  app.get("/:id", zValidator("json", userIdSchema), async (c) => {
    const payload = c.req.valid("json");
    const { status, ...rest } = await getByIdService(payload);
    return c.json(rest, status);
  });

  app.patch(
    "/details",
    zValidator("form", updateUserSchema),
    requireRole([-1]),
    async (c) => {
      const payload = c.req.valid("form");
      const { status, ...rest } = await updateUserDetailsServices(payload, c);
      return c.json(rest, status);
    }
  );

  app.delete(
    "/:id",
    zValidator("json", userIdSchema),
    requireRole([-1]),
    async (c) => {
      const payload = c.req.valid("json");
      const { status, ...rest } = await handleUserSoftDeleteService(payload, c);
      return c.json(rest, status);
    }
  );

  app.patch(
    "/:userId/lock",
    zValidator("json", handleUserAccountLockSchema),
    requireRole([1, 2]),
    async (c) => {
      const payload = c.req.valid("json");
      const { status, ...rest } = await handleUserAccountLockService(
        payload,
        c
      );
      return c.json(rest, status);
    }
  );

  app.post(
    "/:userId/send-email",
    zValidator("form", handleUserSendEmailSchema),
    requireRole([1, 2]),
    async (c) => {
      const payload = c.req.valid("form");
      const { status, ...rest } = await handleUserSendEmailService(payload, c);
      return c.json(rest, status);
    }
  );
};
