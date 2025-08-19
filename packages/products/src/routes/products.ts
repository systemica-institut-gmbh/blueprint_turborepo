import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";

import app from "@repo/shared/hono/app";

import { authRole } from "@repo/auth/middlewares/auth";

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

app.use(
  describeRoute({
    tags: ["Products"],
  })
);

app.post(
  "/",
  zValidator("form", productSchema),
  authRole([1, 2]),
  async (c) => {
    const { image, ...body } = c.req.valid("form");
    const user = c.get("user");

    const { status, ...rest } = await createProductService(body, image, user);

    return c.json(rest, status);
  }
);

app.get(
  "/",
  zValidator("query", getAllProductsSchema),
  authRole([-1]),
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

// app.get(
//   "/:id",
//   zValidator("param", productIdSchema),
//   zValidator("query", getProductByMaskSchema),
//   // authRole([-1]),
//   async (c) => {
//     const { id } = c.req.valid("param");
//     const { mask } = c.req.valid("query");
//     const user = c.get("user");

//     const { status, ...rest } = await getProductByIdService(id, mask, user);

//     return c.json(rest, status);
//   }
// );

// app.get(
//   "/tiers/:id",
//   zValidator("param", productIdSchema),
//   zValidator("query", getProductByMaskSchema),
//   // authRole([-1]),
//   async (c) => {
//     const { id } = c.req.valid("param");
//     const { mask } = c.req.valid("query");
//     const user = c.get("user");

//     const { status, ...rest } = await getTierByIdService(id, mask, user);

//     return c.json(rest, status);
//   }
// );

// app.patch(
//   "/:id",
//   zValidator("param", productIdSchema),
//   zValidator("form", updateProductSchema),
//   // authRole([1, 2]),
//   async (c) => {
//     const { id } = c.req.valid("param");
//     const { image, ...body } = c.req.valid("form");
//     const user = c.get("user");

//     const { status, ...rest } = await updateProductService(
//       id,
//       body,
//       image,
//       user
//     );

//     return c.json(rest, status);
//   }
// );

export default app;
