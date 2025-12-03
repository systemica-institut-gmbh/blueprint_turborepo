// packages/payments-inhouse/src/services/inhouseService.ts
import { Invoice, InvoiceStatus } from "@repo/billings/models/invoice";
import { generateZugferdPdfProcessor } from "../processors/generateZugferdPdf";
import { emailInvoiceProcessor } from "../processors/emailInvoice";
import { reconcileQontoProcessor } from "../processors/reconcileQonto";
import type { ServiceResponse } from "@repo/shared/interfaces/http/response";

/**
 * Generate invoice PDF and email to customer
 * 
 * This is called by @repo/billings after creating an invoice
 * for inhouse payment method
 * 
 * @param invoiceId - Invoice ID to process
 * @returns Service response with PDF URL
 */
export async function generateAndEmailInvoice(
  invoiceId: string
): Promise<ServiceResponse> {
  try {
    const invoice = await Invoice.findById(invoiceId);
    if (!invoice) {
      return {
        status: 404,
        message: "Invoice not found",
      };
    }

    if (invoice.paymentMethod !== "inhouse") {
      return {
        status: 400,
        message: "Invoice is not for inhouse payment method",
      };
    }

    // Generate ZUGFeRD PDF
    console.info(`Generating PDF for invoice ${invoice.invoiceNumber}`);
    const { pdfUrl, pdfBuffer } = await generateZugferdPdfProcessor(invoice);

    // Update invoice with PDF info
    invoice.pdfUrl = pdfUrl;
    invoice.pdfGenerated = true;
    invoice.pdfGeneratedAt = new Date();
    await invoice.save();

    // Email invoice to customer
    console.info(`Emailing invoice ${invoice.invoiceNumber}`);
    await emailInvoiceProcessor(invoice, pdfUrl, pdfBuffer);

    return {
      status: 200,
      message: "Invoice generated and emailed successfully",
      data: {
        pdfUrl,
        invoiceNumber: invoice.invoiceNumber,
        emailSent: true,
      },
    };
  } catch (error) {
    console.error("Failed to generate and email invoice:", error);
    throw error;
  }
}

/**
 * Reconcile Qonto bank transactions with pending invoices
 * 
 * This runs as a scheduled job (hourly) to automatically
 * match incoming bank transfers to invoices
 * 
 * @returns Reconciliation results
 */
export async function reconcileTransactions(): Promise<ServiceResponse> {
  try {
    console.info("Starting transaction reconciliation");
    const results = await reconcileQontoProcessor();

    return {
      status: 200,
      message: "Reconciliation completed successfully",
      data: results,
    };
  } catch (error) {
    console.error("Reconciliation failed:", error);
    throw error;
  }
}

/**
 * Get unmatched transactions for admin review
 * 
 * Lists Qonto transactions that couldn't be matched automatically
 * and invoices that are still pending payment
 * 
 * @returns Unmatched transactions and pending invoices
 */
export async function getUnmatchedTransactions(): Promise<ServiceResponse> {
  try {
    // Get pending inhouse invoices
    const pendingInvoices = await Invoice.find({
      paymentMethod: "inhouse",
      status: InvoiceStatus.PENDING,
    })
      .sort({ issueDate: -1 })
      .limit(50);

    // TODO: Fetch unmatched Qonto transactions
    // This would require storing unmatched transactions in DB
    // For now, return pending invoices only

    return {
      status: 200,
      message: "Unmatched transactions retrieved",
      data: {
        pendingInvoices: pendingInvoices.map((inv) => ({
          id: inv._id,
          invoiceNumber: inv.invoiceNumber,
          amount: inv.grandTotal,
          currency: inv.currency,
          issueDate: inv.issueDate,
          dueDate: inv.dueDate,
          customerName: inv.buyer.name,
        })),
        unmatchedTransactions: [], // TODO: Implement
      },
    };
  } catch (error) {
    console.error("Failed to get unmatched transactions:", error);
    throw error;
  }
}

/**
 * Manually match a Qonto transaction to an invoice
 * 
 * Allows admin to override automatic matching when needed
 * 
 * @param transactionId - Qonto transaction ID
 * @param invoiceId - Invoice ID to match
 * @returns Service response
 */
export async function manualMatch(
  transactionId: string,
  invoiceId: string
): Promise<ServiceResponse> {
  try {
    const invoice = await Invoice.findById(invoiceId);
    if (!invoice) {
      return {
        status: 404,
        message: "Invoice not found",
      };
    }

    if (invoice.status !== InvoiceStatus.PENDING) {
      return {
        status: 400,
        message: "Invoice is not pending payment",
      };
    }

    // TODO: Verify transaction exists in Qonto
    // For now, just mark invoice as paid
    invoice.status = InvoiceStatus.PAID;
    invoice.paidAt = new Date();
    invoice.externalPaymentId = transactionId;
    await invoice.save();

    console.info(
      `Manual match: Transaction ${transactionId} → Invoice ${invoice.invoiceNumber}`
    );

    return {
      status: 200,
      message: "Transaction matched successfully",
      data: {
        invoiceNumber: invoice.invoiceNumber,
        transactionId,
      },
    };
  } catch (error) {
    console.error("Manual match failed:", error);
    throw error;
  }
}