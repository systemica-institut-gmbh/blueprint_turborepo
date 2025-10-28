import { type App } from "@repo/hono";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";

import { authenticateUser, RoleEnum } from "@repo/auth";

import {
  clientSchema,
  getAllClientsSchema,
  idSchema,
  updateClientDetailsSchema,
  updateClientSchema,
} from "../schemas/schemas";
import type {
  ClientPayload,
  GetAllClientsQuery,
  UpdateClientDetailsPayload,
  UpdateClientPayload,
} from "../schemas/schemas";

import {
  createClientService,
  getClientOfUserByIdService,
  getAllClientsService,
  deleteClientService,
  updateClientService,
  updateClientDetailsService,
} from "../services/services";

export const registerClientsRoutes = (app: App) => {
  app.use(
    describeRoute({
      tags: ["Clients"],
    }),
  );

  app.post(
    "/",
    describeRoute({ summary: "Create a client" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("json", clientSchema as any),
    async (c) => {
      const payload = c.req.valid("json") as unknown as ClientPayload;
      const user = c.get("user");

      const { status, ...rest } = await createClientService(payload, user);

      c.status(status);
      return c.json(rest);
    },
  );

  app.get(
    "/",
    describeRoute({ summary: "Get all clients" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("query", getAllClientsSchema as any),
    async (c) => {
      const query = c.req.valid("query") as unknown as GetAllClientsQuery;
      const user = c.get("user");

      const { status, ...rest } = await getAllClientsService(query, user);

      c.status(status);
      return c.json(rest);
    },
  );

  app.get(
    "/:id",
    describeRoute({ summary: "Get client by id" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("param", idSchema as any),
    async (c) => {
      const { id } = c.req.valid("param") as unknown as { id: string };
      const user = c.get("user");

      const { status, ...rest } = await getClientOfUserByIdService(id, user);

      c.status(status);
      return c.json(rest);
    },
  );

  app.patch(
    "/:id",
    describeRoute({ summary: "Update a client" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("param", idSchema as any),
    zValidator("json", updateClientSchema as any),
    async (c) => {
      const { id } = c.req.valid("param") as unknown as { id: string };
      const payload = c.req.valid("json") as unknown as UpdateClientPayload;
      const user = c.get("user");

      const { status, ...rest } = await updateClientService(id, payload, user);

      c.status(status);
      return c.json(rest);
    },
  );

  app.patch(
    "/details/:id",
    describeRoute({ summary: "Update client details" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("param", idSchema as any),
    zValidator("json", updateClientDetailsSchema as any),
    async (c) => {
      const { id } = c.req.valid("param") as unknown as { id: string };
      const payload = c.req.valid(
        "json",
      ) as unknown as UpdateClientDetailsPayload;
      const user = c.get("user");

      const { status, ...rest } = await updateClientDetailsService(
        id,
        payload,
        user,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.delete(
    "/:id",
    describeRoute({ summary: "Delete a client" }),
    authenticateUser({
      roles: [RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.USER],
    }),
    zValidator("param", idSchema as any),
    async (c) => {
      const { id } = c.req.valid("param") as unknown as { id: string };
      const user = c.get("user");

      const { status, ...rest } = await deleteClientService(id, user);

      c.status(status);
      return c.json(rest);
    },
  );
};
