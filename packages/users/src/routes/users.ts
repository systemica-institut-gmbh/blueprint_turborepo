import { describeRoute } from "hono-openapi";
import type { App } from "@repo/hono";
import { validator as zValidator } from "hono-openapi/zod";
import { authenticateUser, RoleEnum } from "@repo/auth";

import {
  getAllUsersSchema,
  userIdSchema,
  updateUserJsonSchema,
  updateUserFormSchema,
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
    zValidator("query", getAllUsersSchema as any),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN],
    }),
    async (c) => {
      const query = c.req.valid("query");

      const { status, ...rest } = await getAllUsersService(query);

      c.status(status);
      return c.json(rest);
    },
  );

  app.get(
    "/:id",
    describeRoute({ summary: "Get user by id" }),
    zValidator("param", userIdSchema as any),
    async (c) => {
      const payload = c.req.valid("param");

      const { status, ...rest } = await getByIdService(payload);

      c.status(status);
      return c.json(rest);
    },
  );

  app.patch(
    "/details",
    describeRoute({ summary: "Update user details (with avatar)" }),
    zValidator("form", updateUserFormSchema as any),
    authenticateUser({
      roles: [-1],
    }),
    async (c) => {
      const { avatar, ...payload } = c.req.valid("form") as any;
      const user = c.get("user");

      const { status, ...rest } = await updateUserDetailsServices(
        payload as any,
        avatar,
        user,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.patch(
    "/details/json",
    describeRoute({ summary: "Update user details (JSON, no avatar)" }),
    zValidator("json", updateUserJsonSchema as any),
    authenticateUser({
      roles: [-1],
    }),
    async (c) => {
      const payload = c.req.valid("json") as any;
      const user = c.get("user");

      const { status, ...rest } = await updateUserDetailsServices(
        payload,
        undefined,
        user,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.delete(
    "/:id",
    describeRoute({ summary: "Soft delete user" }),
    zValidator("param", userIdSchema as any),
    authenticateUser({
      roles: [-1],
    }),
    async (c) => {
      const payload = c.req.valid("param") as any;
      const user = c.get("user");

      const { status, ...rest } = await handleUserSoftDeleteService(
        payload,
        user,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.patch(
    "/:userId/lock",
    describeRoute({ summary: "Lock user account" }),
    zValidator("param", userIdSchema as any),
    zValidator("json", handleUserAccountLockSchema as any),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN],
    }),
    async (c) => {
      const payload = c.req.valid("json") as any;

      const { status, ...rest } = await handleUserAccountLockService(payload);

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/:userId/send-email",
    describeRoute({ summary: "Send email to user" }),
    zValidator("param", userIdSchema as any),
    zValidator("form", handleUserSendEmailSchema as any),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN],
    }),
    async (c) => {
      const payload = c.req.valid("form");

      const { status, ...rest } = await handleUserSendEmailService(payload);

      c.status(status);
      return c.json(rest);
    },
  );
};
