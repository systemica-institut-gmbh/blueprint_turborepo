// packages/payments-mollie/src/processors/createRefund.ts
import { Invoice, InvoiceStatus } from "@repo/billings/models/invoice";
import { getMollieClient } from "../utils/mollieClient";

/**
 * Create Mollie refund for credit note
 */
export async function createMollieRefundProcessor(
  creditNoteId: string,
  originalInvoiceId: string
): Promise<{
  refundId: string;
  status: string;
}> {
  // Get credit note and original invoice
  const creditNote = await Invoice.findById(creditNoteId);
  const originalInvoice = await Invoice.findById(originalInvoiceId);

  if (!creditNote) {
    throw new Error("Credit note not found");
  }

  if (!originalInvoice) {
    throw new Error("Original invoice not found");
  }

  if (!originalInvoice.externalPaymentId) {
    throw new Error("Original invoice has no payment ID");
  }

  // Create Mollie refund
  const mollieClient = getMollieClient();
  
  const refund = await mollieClient.paymentRefunds.create({
    paymentId: originalInvoice.externalPaymentId,
    amount: {
      value: creditNote.grandTotal.toFixed(2),
      currency: creditNote.currency,
    },
    description: `Refund for ${originalInvoice.invoiceNumber}`,
    metadata: {
      creditNoteId: creditNoteId,
      originalInvoiceId: originalInvoiceId,
    },
  });

  // Update credit note with refund ID
  await Invoice.findByIdAndUpdate(creditNoteId, {
    externalPaymentId: refund.id,
    status: InvoiceStatus.PENDING,
  });

  return {
    refundId: refund.id,
    status: refund.status,
  };
}