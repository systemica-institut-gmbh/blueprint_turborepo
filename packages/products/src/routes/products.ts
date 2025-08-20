import { type App } from "@repo/shared/hono/app";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";

import { requireRole } from "@repo/auth/middlewares/auth";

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
    })
  );

  app.post(
    "/",
    describeRoute({ summary: "Create a product" }),
    zValidator("form", productSchema),
    requireRole([1, 2]),
    async (c) => {
      const { image, ...body } = c.req.valid("form");

      const user = c.get("user");

      const { status, ...rest } = await createProductService(body, image, user);

      return c.json(rest, status);
    }
  );

  app.get(
    "/",
    describeRoute({ summary: "Get all products" }),
    zValidator("query", getAllProductsSchema),
    requireRole([-1]),
    async (c) => {
      const { page, limit, filter } = c.req.valid("query");
      const user = c.get("user");

      const { status, ...rest } = await getAllProductsService(
        page,
        limit,
        filter,
        user
      );

      return c.json(rest, status);
    }
  );

  app.get(
    "/:id",
    describeRoute({ summary: "Get a product by id" }),
    zValidator("param", productIdSchema),
    zValidator("query", getProductByMaskSchema),
    requireRole([-1]),
    async (c) => {
      const { id } = c.req.valid("param");
      const { mask } = c.req.valid("query");
      const user = c.get("user");

      const { status, ...rest } = await getProductByIdService(id, mask, user);

      return c.json(rest, status);
    }
  );

  app.get(
    "/tiers/:id",
    describeRoute({ summary: "Get a tier by id" }),
    zValidator("param", productIdSchema),
    zValidator("query", getProductByMaskSchema),
    requireRole([-1]),
    async (c) => {
      const { id } = c.req.valid("param");
      const { mask } = c.req.valid("query");
      const user = c.get("user");

      const { status, ...rest } = await getTierByIdService(id, mask, user);

      return c.json(rest, status);
    }
  );

  app.patch(
    "/:id",
    describeRoute({ summary: "Update a product" }),
    zValidator("param", productIdSchema),
    zValidator("form", updateProductSchema),
    requireRole([1, 2]),
    async (c) => {
      const { id } = c.req.valid("param");
      const { image, ...body } = c.req.valid("form");
      const user = c.get("user");

      const { status, ...rest } = await updateProductService(
        id,
        body,
        image,
        user
      );

      return c.json(rest, status);
    }
  );
};
