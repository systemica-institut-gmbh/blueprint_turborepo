// packages/payments-inhouse/src/processors/reconcileQonto.ts
import { qontoGet, getCreditIban } from "../utils/qontoClient";
import { Invoice, InvoiceStatus } from "@repo/billings/models/invoice";
import { sendEmailProcessor } from "@repo/shared/processors/email/sendEmailProcessor";

type QontoTransaction = {
  id: string;
  transaction_id: string;
  amount: number;
  side: "debit" | "credit";
  reference: string;
  status: "completed" | "pending" | "declined" | "reversed";
  settled_at: string | null;
  updated_at: string;
};

/**
 * Reconcile Qonto transactions with pending invoices
 * 
 * Simple matching rules:
 * 1. Extract invoice number from reference (exact format: RE-PLATFORM-YYMMDD-NNNNN)
 * 2. Find pending invoice with matching number
 * 3. Check if amount matches EXACTLY
 * 4. If exact match: mark paid
 * 5. If no match: skip (admin handles manually)
 * 
 * @returns Reconciliation results
 */
export async function reconcileQontoProcessor(): Promise<{
  matched: number;
  unmatched: number;
}> {
  console.info("Starting Qonto reconciliation...");

  const results = {
    matched: 0,
    unmatched: 0,
  };

  try {
    // Fetch completed credit transactions from Qonto
    const data = await qontoGet<{ transactions: QontoTransaction[] }>("/transactions", {
      iban: getCreditIban(),
      per_page: "100",
      side: "credit", // Incoming only
      status: "completed", // Only completed
    });

    console.info(`Fetched ${data.transactions.length} Qonto transactions`);

    // Process each transaction
    for (const transaction of data.transactions) {
      try {
        // Extract invoice number from reference (strict format)
        const invoiceNumber = extractInvoiceNumber(transaction.reference);
        if (!invoiceNumber) {
          console.warn(`No valid invoice number in reference: ${transaction.reference}`);
          results.unmatched++;
          continue;
        }

        // Find pending invoice with EXACT match (number + amount)
        const invoice = await Invoice.findOne({
          invoiceNumber: invoiceNumber.toUpperCase(),
          status: InvoiceStatus.PENDING,
          paymentMethod: "inhouse",
          grandTotal: transaction.amount, // EXACT amount match
        });

        if (invoice) {
          // MATCH! Mark as paid
          invoice.status = InvoiceStatus.PAID;
          invoice.paidAt = transaction.settled_at 
            ? new Date(transaction.settled_at) 
            : new Date();
          invoice.externalPaymentId = transaction.transaction_id;
          invoice.paidAmount = transaction.amount;
          await invoice.save();

          // Send confirmation email
          await sendPaymentConfirmation(invoice);

          console.info(
            `✓ Matched: ${transaction.transaction_id} → ${invoice.invoiceNumber} (€${transaction.amount})`
          );
          results.matched++;
        } else {
          console.warn(
            `✗ No match for ${invoiceNumber} (amount: €${transaction.amount})`
          );
          results.unmatched++;
        }
      } catch (error) {
        console.error(`Error processing transaction ${transaction.id}:`, error);
        results.unmatched++;
      }
    }

    console.info(
      `Reconciliation complete. Matched: ${results.matched}, Unmatched: ${results.unmatched}`
    );
    return results;
  } catch (error) {
    console.error("Qonto reconciliation failed:", error);
    throw error;
  }
}

/**
 * Extract invoice number from transaction reference
 * Strict format: RE-{PLATFORM}-YYMMDD-NNNNN
 * 
 * Examples:
 * ✓ "RE-BLUEPRINT-250108-00001"
 * ✓ "Payment for RE-BLUEPRINT-250108-00001"
 * ✗ "Invoice 123"
 * ✗ "BLUEPRINT-250108-00001" (missing RE)
 * 
 * @param reference - Transaction reference
 * @returns Invoice number or null
 */
function extractInvoiceNumber(reference: string): string | null {
  if (!reference) return null;

  // Strict pattern: RE-{PLATFORM}-YYMMDD-NNNNN
  const platformName = process.env.PLATFORM_NAME || "BLUEPRINT";
  const pattern = new RegExp(`RE-${platformName}-\\d{6}-\\d{5}`, "i");
  const match = reference.match(pattern);
  
  return match ? match[0].toUpperCase() : null;
}

/**
 * Send payment confirmation email to customer
 */
async function sendPaymentConfirmation(invoice: Invoice): Promise<void> {
  try {
    const emailHtml = `
      <p>Dear ${invoice.buyer.name},</p>
      <p>We have received your payment of €${invoice.grandTotal.toFixed(2)} for invoice <strong>${invoice.invoiceNumber}</strong>.</p>
      <p>Thank you for your business!</p>
      <br>
      <p>Best regards,<br>${invoice.seller.name}</p>
    `;

    await sendEmailProcessor(
      {
        to: invoice.buyer.email,
        subject: `Payment Confirmed - ${invoice.invoiceNumber}`,
        html: emailHtml,
      },
      {} // Empty emailParams object as second argument
    );

    console.info(`Payment confirmation sent: ${invoice.invoiceNumber}`);
  } catch (error) {
    console.error(
      `Failed to send confirmation for ${invoice.invoiceNumber}:`,
      error
    );

  }
}