/* eslint-disable no-useless-catch */
// packages/payments-mollie/src/services/mollieService.ts
import { Invoice, InvoiceStatus } from "@repo/billings/models/invoice";
import { BillingProfile, BillingProfileStatus } from "@repo/billings/models/billingProfile";
import { createMolliePaymentProcessor } from "../processors/createPayment";
import { handleWebhookProcessor } from "../processors/handleWebhook";
import { createMollieRefundProcessor } from "../processors/createRefund";
import { pollMollieRefundStatusProcessor } from "../processors/pollRefundStatus";
import { checkMollieStatusProcessor } from "../processors/checkStatus";
import type { ServiceResponse } from "@repo/shared/interfaces/http/response";

/**
 * Create Mollie payment
 */
export async function createPayment(
  invoiceId: string,
  returnUrl: string
): Promise<ServiceResponse> {
  try {
    const result = await createMolliePaymentProcessor(invoiceId, returnUrl);

    return {
      status: 200,
      message: "Payment created successfully",
      data: result,
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Handle Mollie webhook
 */
export async function handleWebhook(
  molliePaymentId: string
): Promise<ServiceResponse> {
  try {
    const result = await handleWebhookProcessor(molliePaymentId);

    return {
      status: 200,
      message: "Webhook processed successfully",
      data: result,
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Create Mollie refund
 */
export async function createRefund(
  creditNoteId: string,
  originalInvoiceId: string
): Promise<ServiceResponse> {
  try {
    const result = await createMollieRefundProcessor(
      creditNoteId,
      originalInvoiceId
    );

    // Start polling for refund completion
    // TODO: Schedule background job to poll refund status

    return {
      status: 200,
      message: "Refund created successfully",
      data: result,
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Check payment status
 */
export async function checkStatus(invoiceId: string): Promise<ServiceResponse> {
  try {
    const result = await checkMollieStatusProcessor(invoiceId);

    return {
      status: 200,
      message: "Status checked successfully",
      data: result,
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Handle failed payment
 * Increment unpaid count and pause if needed
 */
export async function handleFailedPayment(
  invoiceId: string
): Promise<ServiceResponse> {
  try {
    const invoice = await Invoice.findById(invoiceId);

    if (!invoice || !invoice.billingProfileId) {
      throw new Error("Invoice or billing profile not found");
    }

    const profile = await BillingProfile.findById(invoice.billingProfileId);

    if (!profile) {
      throw new Error("Billing profile not found");
    }

    // Increment unpaid count
    if (profile.type === "subscription" && profile.subscription) {
      profile.subscription.unpaidInvoiceCount += 1;

      // Pause if 3+ unpaid invoices
      if (profile.subscription.unpaidInvoiceCount >= 3) {
        profile.status = BillingProfileStatus.PAUSED;
        await profile.save();

        // TODO: Send suspension email
      } else {
        await profile.save();
        // TODO: Send payment failed email with retry link
      }
    }

    return {
      status: 200,
      message: "Failed payment handled",
      data: {
        unpaidCount: profile.subscription?.unpaidInvoiceCount || 0,
        suspended: profile.status === BillingProfileStatus.PAUSED,
      },
    };
  } catch (error) {
    throw error;
  }
}