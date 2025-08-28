import { type App } from "@repo/shared/hono/app";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";

import { authenticateUser } from "@repo/auth/middlewares/auth";

import { RoleEnum } from "@repo/shared/enums/roles";

import {
  clientSchema,
  getAllClientsSchema,
  idSchema,
  updateClientDetailsSchema,
  updateClientSchema,
} from "../schemas/clients";

import {
  createClientService,
  getClientOfUserByIdService,
  getAllClientsService,
  deleteClientService,
  updateClientService,
  updateClientDetailsService,
} from "../services/clients";

export const registerClientsRoutes = (app: App) => {
  app.use(
    describeRoute({
      tags: ["Clients"],
    })
  );

  app.post(
    "/",
    describeRoute({ summary: "Create a client" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("json", clientSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const user = c.get("user");

      const { status, ...rest } = await createClientService(payload, user);

      c.status(status);
      return c.json(rest);
    }
  );

  app.get(
    "/",
    describeRoute({ summary: "Get all clients" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("query", getAllClientsSchema),
    async (c) => {
      const query = c.req.valid("query");
      const user = c.get("user");

      const { status, ...rest } = await getAllClientsService(query, user);

      c.status(status);
      return c.json(rest);
    }
  );

  app.get(
    "/:id",
    describeRoute({ summary: "Get client by id" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("param", idSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const user = c.get("user");

      const { status, ...rest } = await getClientOfUserByIdService(id, user);

      c.status(status);
      return c.json(rest);
    }
  );

  app.patch(
    "/:id",
    describeRoute({ summary: "Update a client" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("param", idSchema),
    zValidator("json", updateClientSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const payload = c.req.valid("json");
      const user = c.get("user");

      const { status, ...rest } = await updateClientService(id, payload, user);

      c.status(status);
      return c.json(rest);
    }
  );

  app.patch(
    "/details/:id",
    describeRoute({ summary: "Update client details" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("param", idSchema),
    zValidator("json", updateClientDetailsSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const payload = c.req.valid("json");
      const user = c.get("user");

      const { status, ...rest } = await updateClientDetailsService(
        id,
        payload,
        user
      );

      c.status(status);
      return c.json(rest);
    }
  );

  app.delete(
    "/:id",
    describeRoute({ summary: "Delete a client" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("param", idSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const user = c.get("user");

      const { status, ...rest } = await deleteClientService(id, user);

      c.status(status);
      return c.json(rest);
    }
  );
};
