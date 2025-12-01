// packages/payments-mollie/src/processors/checkStatus.ts
import { Invoice, InvoiceStatus } from "@repo/billings/models/invoice";
import { getMollieClient } from "../utils/mollieClient";

/**
 * Check payment status from Mollie
 */
export async function checkMollieStatusProcessor(
  invoiceId: string
): Promise<{
  status: string;
  updated: boolean;
}> {
  // Get invoice
  const invoice = await Invoice.findById(invoiceId);

  if (!invoice) {
    throw new Error("Invoice not found");
  }

  if (!invoice.externalPaymentId) {
    throw new Error("Invoice has no external payment ID");
  }

  // Get payment status from Mollie
  const mollieClient = getMollieClient();
  const payment = await mollieClient.payments.get(invoice.externalPaymentId);

  const currentStatus = invoice.status;
  let newStatus = currentStatus;

  // Map Mollie status to invoice status
  switch (payment.status) {
    case "paid":
      newStatus = InvoiceStatus.PAID;
      break;
    case "failed":
    case "expired":
    case "canceled":
      // Keep as pending to allow retry
      newStatus = InvoiceStatus.PENDING;
      break;
  }

  // Update if status changed
  if (newStatus !== currentStatus) {
    const updateData: any = { status: newStatus };
    
    if (newStatus === InvoiceStatus.PAID) {
      updateData.paidAt = new Date();
      updateData.paidAmount = invoice.grandTotal;
    }

    await Invoice.findByIdAndUpdate(invoiceId, updateData);

    return {
      status: payment.status,
      updated: true,
    };
  }

  return {
    status: payment.status,
    updated: false,
  };
}