import { describeRoute } from "hono-openapi";
import type { App } from "@repo/shared/hono/app";
import { validator as zValidator } from "hono-openapi/zod";
import {
  authenticate,
  authenticateUser,
  requireRole,
} from "@repo/auth/middlewares/auth";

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
    describeRoute({ summary: "Get all users" }),
    zValidator("json", getAllUsersSchema),
    authenticate({
      roles: [1, 2],
    }),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await getAllUsersService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.get(
    "/:id",
    describeRoute({ summary: "Get user by id" }),
    zValidator("json", userIdSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await getByIdService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.patch(
    "/details",
    describeRoute({ summary: "Update user details" }),
    zValidator("form", updateUserSchema),
    authenticate({
      roles: [-1],
    }),
    async (c) => {
      const { avatar, ...payload } = c.req.valid("form");
      const user = c.get("user");

      const { status, ...rest } = await updateUserDetailsServices(
        payload,
        avatar,
        user
      );

      c.status(status);
      return c.json(rest);
    }
  );

  app.delete(
    "/:id",
    describeRoute({ summary: "Soft delete user" }),
    zValidator("json", userIdSchema),
    authenticate({
      roles: [-1],
    }),
    async (c) => {
      const payload = c.req.valid("json");
      const user = c.get("user");

      const { status, ...rest } = await handleUserSoftDeleteService(
        payload,
        user
      );

      c.status(status);
      return c.json(rest);
    }
  );

  app.patch(
    "/:userId/lock",
    describeRoute({ summary: "Lock user account" }),
    zValidator("json", handleUserAccountLockSchema),
    authenticate({
      roles: [1, 2],
    }),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await handleUserAccountLockService(payload);

      c.status(status);
      return c.json(rest);
    }
  );

  app.post(
    "/:userId/send-email",
    describeRoute({ summary: "Send email to user" }),
    zValidator("form", handleUserSendEmailSchema),
    authenticate({
      roles: [1, 2],
    }),
    async (c) => {
      const payload = c.req.valid("form");

      const { status, ...rest } = await handleUserSendEmailService(payload);

      c.status(status);
      return c.json(rest);
    }
  );
};
