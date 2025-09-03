import { type App } from "@repo/shared/hono/app";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";

import { authenticateUser } from "@repo/auth/middlewares/auth";
import { RoleEnum } from "@repo/shared/enums/roles";

import {
  getAllProductsSchema,
  getProductByMaskSchema,
  productIdSchema,
  productSchema,
  updateProductSchema,
} from "../schemas/product";

import {
  createProductService,
  getAllProductsService,
  getProductByIdService,
  getTierByIdService,
  updateProductService,
} from "../services/product";

export const registerProductsRoutes = (app: App) => {
  app.use(
    describeRoute({
      tags: ["Products"],
    }),
  );

  app.post(
    "/",
    describeRoute({ summary: "Create a product" }),
    authenticateUser({
      roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN],
    }),
    zValidator("form", productSchema),
    async (c) => {
      const { image, ...body } = c.req.valid("form");

      const user = c.get("user");

      const { status, ...rest } = await createProductService(body, image, user);

      c.status(status);
      return c.json(rest);
    },
  );

  app.get(
    "/",
    describeRoute({ summary: "Get all products" }),
    authenticateUser({
      allowUnauthenticated: true,
      roles: [-1],
    }),
    zValidator("query", getAllProductsSchema),
    async (c) => {
      const { page, limit, filter } = c.req.valid("query");
      const user = c.get("user");

      const { status, ...rest } = await getAllProductsService(
        page,
        limit,
        filter,
        user,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.get(
    "/:id",
    describeRoute({ summary: "Get a product by id" }),
    authenticateUser({
      allowUnauthenticated: true,
      roles: [-1],
    }),
    zValidator("param", productIdSchema),
    zValidator("query", getProductByMaskSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const { mask } = c.req.valid("query");
      const user = c.get("user");

      const { status, ...rest } = await getProductByIdService(id, mask, user);

      c.status(status);
      return c.json(rest);
    },
  );

  app.get(
    "/tiers/:id",
    describeRoute({ summary: "Get a tier by id" }),
    authenticateUser({
      allowUnauthenticated: true,
      roles: [-1],
    }),
    zValidator("param", productIdSchema),
    zValidator("query", getProductByMaskSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const { mask } = c.req.valid("query");
      const user = c.get("user");

      const { status, ...rest } = await getTierByIdService(id, mask, user);

      c.status(status);
      return c.json(rest);
    },
  );

  app.patch(
    "/:id",
    describeRoute({ summary: "Update a product" }),
    authenticateUser({
      roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN],
    }),
    zValidator("param", productIdSchema),
    zValidator("form", updateProductSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const { image, ...body } = c.req.valid("form");
      const user = c.get("user");

      const { status, ...rest } = await updateProductService(
        id,
        body,
        image,
        user,
      );

      c.status(status);
      return c.json(rest);
    },
  );
};
