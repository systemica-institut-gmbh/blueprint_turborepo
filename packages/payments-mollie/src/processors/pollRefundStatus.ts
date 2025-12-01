// packages/payments-mollie/src/processors/pollRefundStatus.ts
import { Invoice, InvoiceStatus } from "@repo/billings/models/invoice";
import { getMollieClient } from "../utils/mollieClient";

/**
 * Poll Mollie refund status
 * Called by background job every 5 minutes
 */
export async function pollMollieRefundStatusProcessor(
  creditNoteId: string
): Promise<{
  status: string;
  completed: boolean;
}> {
  // Get credit note
  const creditNote = await Invoice.findById(creditNoteId);

  if (!creditNote) {
    throw new Error("Credit note not found");
  }

  if (!creditNote.externalPaymentId) {
    throw new Error("Credit note has no refund ID");
  }

  if (!creditNote.originalInvoiceId) {
    throw new Error("Credit note has no original invoice reference");
  }

  // Get original invoice for payment ID
  const originalInvoice = await Invoice.findById(creditNote.originalInvoiceId);
  
  if (!originalInvoice || !originalInvoice.externalPaymentId) {
    throw new Error("Original invoice or payment ID not found");
  }

  // Get refund status from Mollie
  const mollieClient = getMollieClient();
  const refund = await mollieClient.paymentRefunds.get(
    creditNote.externalPaymentId,
    {
      paymentId: originalInvoice.externalPaymentId,
    }
  );

  // Check if refunded
  if (refund.status === "refunded") {
    await Invoice.findByIdAndUpdate(creditNoteId, {
      status: InvoiceStatus.PAID,
      paidAt: new Date(),
      paidAmount: creditNote.grandTotal,
    });

    return {
      status: refund.status,
      completed: true,
    };
  }

  // Check if failed
  if (refund.status === "failed") {
    throw new Error(`Refund failed: ${refund.id}`);
  }

  return {
    status: refund.status,
    completed: false,
  };
}