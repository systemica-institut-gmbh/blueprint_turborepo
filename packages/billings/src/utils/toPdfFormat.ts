import type { Invoice } from "../models/invoice";
import type { InvoiceContentVariables } from "@repo/pdfs/schemas/documents/invoice";

/**
 * Converts billing invoice to PDF package format
 * Key mapping: customerId → clientNumber
 */
export async function invoiceToPdfFormat(
  invoice: Invoice
): Promise<InvoiceContentVariables> {
  // Get logo from file storage (implement based on your setup)
  const logoUrl = ""; // TODO: await getBase64Logo();
  const qrCode = invoice.visual?.qrCodeUrl
    ? "" // TODO: await getBase64QrCode(invoice.visual.qrCodeUrl)
    : undefined;

  return {
    documentDetails: {
      logoUrl,
      contact: invoice.visual?.contactLines || [],
      qrCode,
    },

    sellerDetails: {
      company: invoice.seller!.name,
      firstname: undefined,
      surname: undefined,
      streetAddress: invoice.seller!.address!.street,
      postalCode: invoice.seller!.address!.postalCode,
      city: invoice.seller!.address!.city,
      country: invoice.seller!.address!.countryCode,
      vatId: invoice.seller!.vatId,
    },

    buyerDetails: {
      company: invoice.buyer!!.companyName || undefined,
      firstname: invoice.buyer!.name.split(" ")[0] || undefined,
      surname: invoice.buyer!.name.split(" ").slice(1).join(" ") || undefined,
      streetAddress: invoice.buyer!.address!.street,
      postalCode: invoice.buyer!.address!.postalCode,
      city: invoice.buyer!.address!.city,
      country: invoice.buyer!.address!.countryCode,
      vatId: invoice.buyer!.vatId,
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
      paymentProcessor: invoice.payment!.processor as any,
      paymentMethod: mapPaymentMethod(invoice.payment!.meansTypeCode),
      currency: invoice.header!.currencyCode,
      lineItems: invoice.lineItems.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPriceIncludingVat: item.grossAmount / item.quantity,
        discount: item.discount,
        vatRate: item.vatRate,
        totalIncludingVat: item.grossAmount,
      })),
      bankTransfer: invoice.payment!.bankTransfer
        ? {
            iban: invoice.payment!.bankTransfer.iban || "",
            bic: invoice.payment!.bankTransfer.bic || "",
            accountHolder: invoice.payment!.bankTransfer.accountHolder || "",
            bankName: invoice.payment!.bankTransfer.bankName || "",
          }
        : undefined,
    },

    invoiceDetails: {
      invoiceStatus: invoice.metadata!.status as any,
      invoiceNumber: invoice.header!.number,
      invoiceDate: invoice.header!.issueDate,
      invoiceTotal: invoice.totals!.grossAmount,
      invoiceDueDays: calculateDueDays(
        invoice.header!.issueDate,
        invoice.header!.dueDate!
      ),
      clientNumber: invoice.customerId, // KEY MAPPING
      orderNumber: invoice.header!.buyerReference,
    },
  };
}

function mapPaymentMethod(
  meansTypeCode: string
): "bank_transfer" | "credit_card" | "direct_debit" {
  const mapping: Record<string, any> = {
    "58": "bank_transfer", // SEPA credit transfer
    "48": "credit_card",
    "49": "direct_debit",
  };
  return mapping[meansTypeCode] || "bank_transfer";
}

function calculateDueDays(issueDate: Date, dueDate: Date): number {
  const diff = dueDate.getTime() - issueDate.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}