// packages/products/src/routes/product.ts
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { describeRoute } from "hono-openapi";
import { authenticateUser } from "@repo/auth/middlewares";
import { RoleEnum } from "@repo/auth/constants";
import type { App } from "@repo/configs/hono/app";
import type { DecodedUser } from "@repo/users/interfaces";

// Schemas
import * as productSchemas from "../schemas/product";
import * as variantSchemas from "../schemas/variant";
import * as planSchemas from "../schemas/plan";
import * as priceSchemas from "../schemas/price";

// Services
import * as productService from "../services/product";
import * as variantService from "../services/variant";
import * as planService from "../services/plan";
import * as priceService from "../services/price";

type ValidatorTarget = Parameters<typeof zValidator>[0];
type ValidatorOptions = Parameters<typeof zValidator>[2];

const zv = (
  target: ValidatorTarget,
  schema: unknown,
  options?: ValidatorOptions,
) => zValidator(target, schema as Parameters<typeof zValidator>[1], options);

export function registerProductRoutes(app: App) {
  const products = new Hono<{ Variables: { user: DecodedUser | undefined } }>();

  products.use(describeRoute({ tags: ["Products"] }));

  // ========== PRODUCT ROUTES ==========

  // Create product (Admin only)
  products.post(
    "/",
    describeRoute({ summary: "Create a product" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("form", productSchemas.createProductSchema),
    async (c) => {
      const data = c.req.valid("form");
      const { status, ...rest } = await productService.createProduct(data);
      c.status(status);
      return c.json(rest);
    },
  );

  // Get all products (Public)
  products.get(
    "/",
    describeRoute({ summary: "Get all products" }),
    authenticateUser({ allowUnauthenticated: true, roles: [-1] }),
    zv("query", productSchemas.getProductsQuerySchema),
    async (c) => {
      const query = c.req.valid("query");
      const { status, ...rest } = await productService.getProducts(query);
      c.status(status);
      return c.json(rest);
    },
  );

  // Get product by ID (Public) - supports both _id and human-readable id
  products.get(
    "/:productId",
    describeRoute({ summary: "Get product by ID or human-readable ID" }),
    authenticateUser({ allowUnauthenticated: true, roles: [-1] }),
    zv("param", productSchemas.productIdSchema),
    async (c) => {
      const { productId } = c.req.valid("param");
      const { status, ...rest } = await productService.getProductById(
        productId.toString(),
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // Update product (Admin only)
  products.patch(
    "/:productId",
    describeRoute({ summary: "Update a product" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", productSchemas.productIdSchema),
    zv("form", productSchemas.updateProductSchema),
    async (c) => {
      const { productId } = c.req.valid("param");
      const data = c.req.valid("form");
      const { status, ...rest } = await productService.updateProduct(
        productId.toString(),
        data,
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // Delete product (Admin only) - Soft delete
  products.delete(
    "/:productId",
    describeRoute({ summary: "Delete a product (soft delete)" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", productSchemas.productIdSchema),
    async (c) => {
      const { productId } = c.req.valid("param");
      const { status, ...rest } = await productService.deleteProduct(
        productId.toString(),
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // Restore product (Admin only)
  products.post(
    "/:productId/restore",
    describeRoute({ summary: "Restore a deleted product" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", productSchemas.productIdSchema),
    async (c) => {
      const { productId } = c.req.valid("param");
      const { status, ...rest } = await productService.restoreProduct(
        productId.toString(),
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // ========== VARIANT ROUTES ==========

  // Create variant (Admin only)
  products.post(
    "/:productId/variants",
    describeRoute({ summary: "Create a variant for a product" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", productSchemas.productIdSchema),
    zv("json", variantSchemas.createVariantSchema),
    async (c) => {
      const { productId } = c.req.valid("param");
      const data = c.req.valid("json");
      data.productId = productId;
      const { status, ...rest } = await variantService.createVariant(data);
      c.status(status);
      return c.json(rest);
    },
  );

  // Get variants by product (Public)
  products.get(
    "/:productId/variants",
    describeRoute({ summary: "Get variants for a product" }),
    authenticateUser({ allowUnauthenticated: true, roles: [-1] }),
    zv("param", productSchemas.productIdSchema),
    async (c) => {
      const { productId } = c.req.valid("param");
      const { status, ...rest } = await variantService.getVariants({
        productId,
        limit: 20,
        offset: 0,
        sort: "-createdAt",
      });
      c.status(status);
      return c.json(rest);
    },
  );

  // Get all variants (Admin only)
  products.get(
    "/variants/all",
    describeRoute({ summary: "Get all variants" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("query", variantSchemas.getVariantsQuerySchema),
    async (c) => {
      const query = c.req.valid("query");
      const { status, ...rest } = await variantService.getVariants(query);
      c.status(status);
      return c.json(rest);
    },
  );

  // Get variant by ID (Public)
  products.get(
    "/variants/:variantId",
    describeRoute({ summary: "Get variant by ID or human-readable ID" }),
    authenticateUser({ allowUnauthenticated: true, roles: [-1] }),
    zv("param", variantSchemas.variantIdSchema),
    async (c) => {
      const { variantId } = c.req.valid("param");
      const { status, ...rest } = await variantService.getVariantById(
        variantId.toString(),
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // Update variant (Admin only)
  products.patch(
    "/variants/:variantId",
    describeRoute({ summary: "Update a variant" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", variantSchemas.variantIdSchema),
    zv("json", variantSchemas.updateVariantSchema),
    async (c) => {
      const { variantId } = c.req.valid("param");
      const data = c.req.valid("json");
      const { status, ...rest } = await variantService.updateVariant(
        variantId.toString(),
        data,
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // Delete variant (Admin only) - Soft delete
  products.delete(
    "/variants/:variantId",
    describeRoute({ summary: "Delete a variant (soft delete)" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", variantSchemas.variantIdSchema),
    async (c) => {
      const { variantId } = c.req.valid("param");
      const { status, ...rest } = await variantService.deleteVariant(
        variantId.toString(),
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // Restore variant (Admin only)
  products.post(
    "/variants/:variantId/restore",
    describeRoute({ summary: "Restore a deleted variant" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", variantSchemas.variantIdSchema),
    async (c) => {
      const { variantId } = c.req.valid("param");
      const { status, ...rest } = await variantService.restoreVariant(
        variantId.toString(),
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // ========== PLAN ROUTES ==========

  // Create plan (Admin only)
  products.post(
    "/variants/:variantId/plans",
    describeRoute({ summary: "Create a plan for a variant" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", variantSchemas.variantIdSchema),
    zv("json", planSchemas.createPlanSchema),
    async (c) => {
      const { variantId } = c.req.valid("param");
      const data = c.req.valid("json");
      // Override variantId from URL
      data.variantId = variantId;
      const { status, ...rest } = await planService.createPlan(data);
      c.status(status);
      return c.json(rest);
    },
  );

  // Get all plans (Public with filters)
  products.get(
    "/plans/all",
    describeRoute({ summary: "Get all plans" }),
    authenticateUser({ allowUnauthenticated: true, roles: [-1] }),
    zv("query", planSchemas.getPlansQuerySchema),
    async (c) => {
      const query = c.req.valid("query");
      const { status, ...rest } = await planService.getPlans(query);
      c.status(status);
      return c.json(rest);
    },
  );

  // Get plan by ID (Public)
  products.get(
    "/plans/:planId",
    describeRoute({ summary: "Get plan by ID or human-readable ID" }),
    authenticateUser({ allowUnauthenticated: true, roles: [-1] }),
    zv("param", planSchemas.planIdSchema),
    async (c) => {
      const { planId } = c.req.valid("param");
      const { status, ...rest } = await planService.getPlanById(
        planId.toString(),
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // Get plans by variant (Public)
  products.get(
    "/variants/:variantId/plans",
    describeRoute({ summary: "Get plans for a variant" }),
    authenticateUser({ allowUnauthenticated: true, roles: [-1] }),
    zv("param", variantSchemas.variantIdSchema),
    zv("query", planSchemas.getPlansQuerySchema.omit({ variantId: true })),
    async (c) => {
      const { variantId } = c.req.valid("param");
      const query = c.req.valid("query");
      const { status, ...rest } = await planService.getPlans({
        ...query,
        variantId,
      });
      c.status(status);
      return c.json(rest);
    },
  );

  // Update plan (Admin only)
  products.patch(
    "/plans/:planId",
    describeRoute({ summary: "Update a plan" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", planSchemas.planIdSchema),
    zv("json", planSchemas.updatePlanSchema),
    async (c) => {
      const { planId } = c.req.valid("param");
      const data = c.req.valid("json");
      const { status, ...rest } = await planService.updatePlan(
        planId.toString(),
        data,
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // Delete plan (Admin only)
  products.delete(
    "/plans/:planId",
    describeRoute({ summary: "Delete a plan" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", planSchemas.planIdSchema),
    async (c) => {
      const { planId } = c.req.valid("param");
      const { status, ...rest } = await planService.deletePlan(
        planId.toString(),
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // ========== PRICE ROUTES ==========

  // Create price (Admin only)
  products.post(
    "/plans/:planId/prices",
    describeRoute({ summary: "Create a price for a plan" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", planSchemas.planIdSchema),
    zv("json", priceSchemas.createPriceSchema),
    async (c) => {
      const { planId } = c.req.valid("param");
      const data = c.req.valid("json");
      data.planId = planId;
      const { status, ...rest } = await priceService.createPrice(data);
      c.status(status);
      return c.json(rest);
    },
  );

  // Get prices by plan (Public)
  products.get(
    "/plans/:planId/prices",
    describeRoute({ summary: "Get prices for a plan" }),
    authenticateUser({ allowUnauthenticated: true, roles: [-1] }),
    zv("param", planSchemas.planIdSchema),
    zv("query", priceSchemas.getPricesQuerySchema.omit({ planId: true })),
    async (c) => {
      const { planId } = c.req.valid("param");
      const query = c.req.valid("query");
      const { status, ...rest } = await priceService.getPrices({
        ...query,
        planId,
      });
      c.status(status);
      return c.json(rest);
    },
  );

  // Get current price for cycle count (Public)
  products.get(
    "/plans/:planId/current-price",
    describeRoute({
      summary: "Get current price for cycle count and currency",
    }),
    authenticateUser({ allowUnauthenticated: true, roles: [-1] }),
    zv("param", planSchemas.planIdSchema),
    zv("query", priceSchemas.getCurrentPriceQuerySchema.omit({ planId: true })),
    async (c) => {
      const { planId } = c.req.valid("param");
      const query = c.req.valid("query");
      const { status, ...rest } = await priceService.getCurrentPrice({
        ...query,
        planId,
      });
      c.status(status);
      return c.json(rest);
    },
  );

  // Get price by ID (Admin only)
  products.get(
    "/prices/:priceId",
    describeRoute({ summary: "Get price by ID or human-readable ID" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", priceSchemas.priceIdSchema),
    async (c) => {
      const { priceId } = c.req.valid("param");
      const { status, ...rest } = await priceService.getPriceById(
        priceId.toString(),
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // Update price (Admin only)
  products.patch(
    "/prices/:priceId",
    describeRoute({ summary: "Update a price" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", priceSchemas.priceIdSchema),
    zv("json", priceSchemas.updatePriceSchema),
    async (c) => {
      const { priceId } = c.req.valid("param");
      const data = c.req.valid("json");
      const { status, ...rest } = await priceService.updatePrice(
        priceId.toString(),
        data,
      );
      c.status(status);
      return c.json(rest);
    },
  );

  // Delete price (Admin only)
  products.delete(
    "/prices/:priceId",
    describeRoute({ summary: "Delete a price" }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zv("param", priceSchemas.priceIdSchema),
    async (c) => {
      const { priceId } = c.req.valid("param");
      const { status, ...rest } = await priceService.deletePrice(
        priceId.toString(),
      );
      c.status(status);
      return c.json(rest);
    },
  );

  app.route("/products", products);
}
