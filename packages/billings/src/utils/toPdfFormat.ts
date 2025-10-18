import type { Invoice } from "../models/invoice";
import type { InvoiceContentVariables } from "@repo/pdfs/schemas/documents/invoice";
import { round } from "./rounding";

/**
 * Converts base64 data URL to base64 string (removes data:image/png;base64, prefix)
 */
function extractBase64(dataUrl: string): string {
  return dataUrl.replace(/^data:image\/\w+;base64,/, "");
}

/**
 * Fetches an image URL and converts it to base64
 */
async function imageUrlToBase64(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString("base64");
    // Return with data URL prefix for proper display
    return `data:image/png;base64,${base64}`;
  } catch (error) {
    throw new Error(`Failed to fetch image from ${url}: ${error}`);
  }
}

/**
 * Gets company logo as base64 string
 */
async function getBase64Logo(): Promise<string> {
  const logoUrl = process.env.COMPANY_LOGO_URL;
  if (!logoUrl) {
    throw new Error("COMPANY_LOGO_URL environment variable is not set");
  }
  return await imageUrlToBase64(logoUrl);
}

/**
 * Gets QR code as base64 string
 */
async function getBase64QrCode(qrCodeUrl: string): Promise<string> {
  return await imageUrlToBase64(qrCodeUrl);
}

/**
 * Converts billing invoice to PDF package format
 * Key mapping: customerId → clientNumber
 */
export async function invoiceToPdfFormat(
  invoice: Invoice
): Promise<InvoiceContentVariables> {
  // Fetch logo (REQUIRED)
  const logoUrl = await getBase64Logo();

  // Fetch QR code if available (OPTIONAL)
  const qrCode = invoice.visual?.qrCodeUrl
    ? await getBase64QrCode(invoice.visual.qrCodeUrl)
    : undefined;

  return {
    documentDetails: {
      logoUrl, // Now properly base64
      contact: invoice.visual?.contactLines || [],
      qrCode, // Now properly base64 or undefined
    },

    sellerDetails: {
      company: invoice.seller.name,
      firstname: undefined,
      surname: undefined,
      streetAddress: invoice.seller.address.street,
      postalCode: invoice.seller.address.postalCode,
      city: invoice.seller.address.city,
      country: invoice.seller.address.countryCode,
      vatId: invoice.seller.vatId,
    },

    buyerDetails: {
      company: invoice.buyer.companyName || undefined,
      firstname: invoice.buyer.name.split(" ")[0] || undefined,
      surname: invoice.buyer.name.split(" ").slice(1).join(" ") || undefined,
      streetAddress: invoice.buyer.address.street,
      postalCode: invoice.buyer.address.postalCode,
      city: invoice.buyer.address.city,
      country: invoice.buyer.address.countryCode,
      vatId: invoice.buyer.vatId,
    },

    shippingDetails: invoice.delivery
      ? {
          company: invoice.delivery.name,
          firstname: undefined,
          surname: undefined,
          streetAddress: invoice.delivery.address?.street || "",
          postalCode: invoice.delivery.address?.postalCode || "",
          city: invoice.delivery.address?.city || "",
          country: invoice.delivery.address?.countryCode || "",
        }
      : undefined,

    paymentDetails: {
      paymentProcessor: invoice.payment.processor as "mollie" | "inhouse",
      paymentMethod: mapPaymentMethod(invoice.payment.meansTypeCode),
      currency: invoice.header.currencyCode,
      lineItems: invoice.lineItems.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPriceIncludingVat: round(item.grossAmount / item.quantity, 2),
        discount: round(item.discount, 2), // Ensure 0-100 range
        vatRate: round(item.vatRate, 2), // Ensure 0-100 range (e.g., 19, not 0.19)
        totalIncludingVat: round(item.grossAmount, 2),
      })),
      bankTransfer: invoice.payment.bankTransfer
        ? {
            iban: invoice.payment.bankTransfer.iban || "",
            bic: invoice.payment.bankTransfer.bic || "",
            accountHolder: invoice.payment.bankTransfer.accountHolder || "",
            bankName: invoice.payment.bankTransfer.bankName || "",
          }
        : undefined,
    },

    invoiceDetails: {
      invoiceStatus: mapInvoiceStatus(invoice.metadata.status),
      invoiceNumber: invoice.header.number,
      invoiceDate: invoice.header.issueDate,
      invoiceTotal: round(invoice.totals.grossAmount, 2),
      invoiceDueDays: calculateDueDays(
        invoice.header.issueDate,
        invoice.header.dueDate!
      ),
      clientNumber: invoice.customerId, // KEY MAPPING
      orderNumber: invoice.header.buyerReference,
    },
  };
}

function mapPaymentMethod(
  meansTypeCode: string
): "bank_transfer" | "credit_card" | "direct_debit" {
  const mapping: Record<string, "bank_transfer" | "credit_card" | "direct_debit"> = {
    "58": "bank_transfer", // SEPA credit transfer
    "48": "credit_card",
    "49": "direct_debit",
  };
  return mapping[meansTypeCode] || "bank_transfer";
}

function mapInvoiceStatus(
  status: string
): "pending" | "cancelled" | "paid" | "overdue" | "escalated" {
  // Map internal status to PDF schema status
  const mapping: Record<string, "pending" | "cancelled" | "paid" | "overdue" | "escalated"> = {
    pending: "pending",
    paid: "paid",
    overdue: "overdue",
    cancelled: "cancelled",
    // Add escalated if you use it internally
  };
  return mapping[status] || "pending";
}

function calculateDueDays(issueDate: Date, dueDate: Date): number {
  const diff = dueDate.getTime() - issueDate.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}