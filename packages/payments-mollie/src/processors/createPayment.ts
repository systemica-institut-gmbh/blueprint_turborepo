// packages/payments-mollie/src/processors/createPayment.ts
import { Invoice, InvoiceStatus } from "@repo/billings/models/invoice";
import { getMollieClient } from "../utils/mollieClient";

/**
 * Create Mollie payment for invoice
 */
export async function createMolliePaymentProcessor(
  invoiceId: string,
  returnUrl: string
): Promise<{
  paymentUrl: string;
  paymentId: string;
}> {
  // Get invoice
  const invoice = await Invoice.findById(invoiceId);

  if (!invoice) {
    throw new Error("Invoice not found");
  }

  if (invoice.status !== InvoiceStatus.PENDING) {
    throw new Error("Invoice is not pending");
  }

  // Create Mollie payment
  const mollieClient = getMollieClient();

  const payment = await mollieClient.payments.create({
    amount: {
      value: invoice.grandTotal.toFixed(2),
      currency: invoice.currency,
    },
    description: `Invoice ${invoice.invoiceNumber}`,
    redirectUrl: `${returnUrl}?invoiceId=${invoiceId}`,
    webhookUrl: `${process.env.API_URL}/payments/mollie/webhook`,
    metadata: {
      invoiceId: invoiceId,
      userId: invoice.userId.toString(),
      type: invoice.type,
    },
  });

  // Update invoice with payment ID
  await Invoice.findByIdAndUpdate(invoiceId, {
    externalPaymentId: payment.id,
    status: InvoiceStatus.PENDING,
  });

  return {
    paymentUrl: payment.getCheckoutUrl() || "",
    paymentId: payment.id,
  };
}