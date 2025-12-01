// packages/payments-mollie/src/routes/index.ts
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { mongoObjectId } from "@repo/validation/zod/mongoose";
import * as mollieService from "../services/mollieService";

// Schemas
const createPaymentSchema = z.object({
  invoiceId: mongoObjectId,
  returnUrl: z.string().url(),
}).strict();

const createRefundSchema = z.object({
  creditNoteId: mongoObjectId,
  originalInvoiceId: mongoObjectId,
}).strict();

const invoiceIdParamSchema = z.object({
  invoiceId: mongoObjectId,
}).strict();

const returnQuerySchema = z.object({
  invoiceId: mongoObjectId.optional(),
}).strict();

export function registerMolliePaymentRoutes(app: any) {
  const mollie = new Hono();

  // ========== INTERNAL ENDPOINTS (called by @repo/billings) ==========

  // Create payment
  mollie.post(
    "/create-payment",
    zValidator("json", createPaymentSchema),
    async (c) => {
      try {
        const data = c.req.valid("json");

        const { status, ...rest } = await mollieService.createPayment(
          data.invoiceId.toString(),
          data.returnUrl
        );

        return c.json(rest, status as any);
      } catch (error) {
        console.error("Create payment error:", error);
        return c.json(
          { 
            message: error instanceof Error ? error.message : "Failed to create payment" 
          },
          500
        );
      }
    }
  );

  // Create refund
  mollie.post(
    "/create-refund",
    zValidator("json", createRefundSchema),
    async (c) => {
      try {
        const data = c.req.valid("json");

        const { status, ...rest } = await mollieService.createRefund(
          data.creditNoteId.toString(),
          data.originalInvoiceId.toString()
        );

        return c.json(rest, status as any);
      } catch (error) {
        console.error("Create refund error:", error);
        return c.json(
          { 
            message: error instanceof Error ? error.message : "Failed to create refund" 
          },
          500
        );
      }
    }
  );

  // Check status
  mollie.get(
    "/status/:invoiceId",
    zValidator("param", invoiceIdParamSchema),
    async (c) => {
      try {
        const { invoiceId } = c.req.valid("param");

        const { status, ...rest } = await mollieService.checkStatus(
          invoiceId.toString()
        );

        return c.json(rest, status as any);
      } catch (error) {
        console.error("Check status error:", error);
        return c.json(
          { 
            message: error instanceof Error ? error.message : "Failed to check status" 
          },
          500
        );
      }
    }
  );

  // ========== PUBLIC ENDPOINTS ==========

  // Webhook (Mollie calls this)
  mollie.post("/webhook", async (c) => {
    try {
      const body = await c.req.parseBody();
      const molliePaymentId = body.id as string;

      if (!molliePaymentId) {
        return c.json({ message: "Missing payment ID" }, 400);
      }

      await mollieService.handleWebhook(molliePaymentId);
      
      // Always return 200 to Mollie to acknowledge receipt
      return c.text("OK", 200);
    } catch (error) {
      console.error("Webhook error:", error);
      // Still return 200 to prevent Mollie from retrying
      return c.text("OK", 200);
    }
  });

  // Return page (user returns from Mollie)
  mollie.get("/return", async (c) => {
    try {
      const invoiceId = c.req.query("invoiceId");

      if (invoiceId) {
        // Optionally check payment status
        try {
          await mollieService.checkStatus(invoiceId);
        } catch (error) {
          console.error("Error checking status on return:", error);
        }
      }

      // Redirect to frontend
      const redirectUrl = invoiceId
        ? `${process.env.APP_URL}/invoices/${invoiceId}?payment=processing`
        : `${process.env.APP_URL}/invoices?payment=processing`;

      return c.redirect(redirectUrl);
    } catch (error) {
      console.error("Return page error:", error);
      return c.redirect(`${process.env.APP_URL}/invoices?payment=error`);
    }
  });

  // Mount routes
  app.route("/payments/mollie", mollie);
}