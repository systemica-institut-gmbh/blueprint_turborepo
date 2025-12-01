// packages/payments-mollie/src/processors/handleWebhook.ts
import { getMollieClient } from "../utils/mollieClient";
import { Invoice, InvoiceStatus } from "@repo/billings/models/invoice";
import type { Payment } from "@mollie/api-client";

/**
 * Handle Mollie webhook
 * 
 * Mollie only sends payment ID in webhook, we must fetch full status
 * 
 * Status mapping:
 * - paid → paid (invoice paid, grant access)
 * - failed → pending (allow retry)
 * - expired → pending (allow retry)
 * - canceled → cancelled (user canceled)
 * - pending/open → pending (awaiting completion)
 * 
 * @param paymentId - Mollie payment ID from webhook
 * @returns Updated invoice
 */
export async function handleWebhookProcessor(paymentId: string): Promise<{
  invoice: Invoice;
  paymentStatus: string;
  statusChanged: boolean;
}> {
  console.info(`Processing Mollie webhook for payment ${paymentId}`);

  try {
    const mollieClient = getMollieClient();

    // Step 1: Fetch payment from Mollie (NEVER trust webhook data)
    const payment: Payment = await mollieClient.payments.get(paymentId);

    console.info(`Payment ${paymentId} status: ${payment.status}`);

    // Step 2: Find invoice
    const invoice = await Invoice.findOne({
      externalPaymentId: payment.id,
    });

    if (!invoice) {
      throw new Error(`Invoice not found for payment ${paymentId}`);
    }

    const previousStatus = invoice.status;

    // Step 3: Update invoice based on Mollie status
    switch (payment.status) {
      case "paid":
        invoice.status = InvoiceStatus.PAID;
        invoice.paidAt = payment.paidAt ? new Date(payment.paidAt) : new Date();
        invoice.paidAmount = parseFloat(payment.amount.value);
        break;

      case "failed":
      case "expired":
        // Keep as pending, allow user to retry
        invoice.status = InvoiceStatus.PENDING;
        break;

      case "canceled":
        invoice.status = InvoiceStatus.CANCELLED;
        break;

      case "pending":
      case "open":
        invoice.status = InvoiceStatus.PENDING;
        break;

      default:
        console.warn(`Unknown payment status: ${payment.status}`);
        invoice.status = InvoiceStatus.PENDING;
    }

    await invoice.save();

    const statusChanged = previousStatus !== invoice.status;

    console.info(
      `Invoice ${invoice.invoiceNumber} status: ${previousStatus} → ${invoice.status}`
    );

    return {
      invoice,
      paymentStatus: payment.status,
      statusChanged,
    };
  } catch (error) {
    console.error(`Webhook processing failed for payment ${paymentId}:`, error);
    throw error;
  }
}