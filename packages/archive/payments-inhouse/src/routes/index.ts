// packages/payments-inhouse/src/routes/index.ts
import { Hono } from "hono";
import { validator as zValidator } from "hono-openapi";
import { describeRoute } from "hono-openapi";
import { authenticateUser } from "@repo/auth/middlewares";
import { RoleEnum } from "@repo/auth/constants";
import { z } from "zod";
import { mongoObjectId } from "@repo/validation/zod/mongoose";
import type { App } from "@repo/configs/hono/app";
import * as inhouseService from "../services/inhouseService";

export function registerInhousePaymentRoutes(app: App) {
  const inhouse = new Hono();

  inhouse.use(describeRoute({ tags: ["Payments - Inhouse"] }));

  // ========== INTERNAL ROUTES (called by @repo/billings) ==========
  
  // Generate and email invoice PDF
  inhouse.post(
    "/generate-invoice",
    describeRoute({ 
      summary: "Generate invoice PDF and email",
      description: "Creates ZUGFeRD-compliant PDF and emails to customer with payment instructions"
    }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zValidator("json", z.object({ 
      invoiceId: mongoObjectId 
    })),
    async (c) => {
      const body = await c.req.json();
      const validatedData = z.object({ invoiceId: mongoObjectId }).parse(body);
      
      const { status, ...rest } = await inhouseService.generateAndEmailInvoice(
        validatedData.invoiceId.toString()
      );
      
      return c.json(rest, status as any);
    }
  );

  // Trigger reconciliation manually
  inhouse.post(
    "/reconcile",
    describeRoute({ 
      summary: "Reconcile Qonto transactions",
      description: "Manually trigger reconciliation of bank transfers with pending invoices"
    }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    async (c) => {
      const { status, ...rest } = await inhouseService.reconcileTransactions();
      return c.json(rest, status as any);
    }
  );

  // ========== ADMIN ROUTES ==========
  
  // Get unmatched transactions and pending invoices
  inhouse.get(
    "/unmatched",
    describeRoute({ 
      summary: "Get unmatched transactions",
      description: "List transactions that couldn't be matched automatically"
    }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    async (c) => {
      const { status, ...rest } = await inhouseService.getUnmatchedTransactions();
      return c.json(rest, status as any);
    }
  );

  // Manually match transaction to invoice
  inhouse.post(
    "/manual-match",
    describeRoute({ 
      summary: "Manually match transaction",
      description: "Admin override to match a specific transaction to an invoice"
    }),
    authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
    zValidator(
      "json",
      z.object({
        transactionId: z.string().min(1),
        invoiceId: mongoObjectId,
      })
    ),
    async (c) => {
      const body = await c.req.json();
      const validatedData = z.object({
        transactionId: z.string().min(1),
        invoiceId: mongoObjectId,
      }).parse(body);
      
      const { status, ...rest } = await inhouseService.manualMatch(
        validatedData.transactionId,
        validatedData.invoiceId.toString()
      );
      
      return c.json(rest, status as any);
    }
  );

  app.route("/payments/inhouse", inhouse);
}