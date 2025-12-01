// packages/payments-inhouse/src/utils/toFileApiFormat.ts
import type { Invoice } from "@repo/billings/models/invoice";

/**
 * Convert Invoice model to FileAPI document_data format
 * This matches the Python ZUGFeRD generator's expected input
 * 
 * @param invoice - Invoice to convert
 * @returns FileAPI-compatible document data
 */
export function toFileApiFormat(invoice: Invoice): Record<string, any> {
  return {
    // Document identification
    invoice_number: invoice.invoiceNumber,
    issue_date: invoice.issueDate.toISOString().split("T")[0],
    due_date: invoice.dueDate?.toISOString().split("T")[0],
    currency_code: invoice.currency,

    // Document type
    document_type: invoice.type,
    use_negative_amounts: invoice.useNegativeAmounts,
    referenced_document_id: invoice.originalInvoiceId?.toString(),
    credit_reason: invoice.creditNoteType,

    // Parties (snapshot data)
    seller: {
      name: invoice.seller.name,
      address: {
        street: invoice.seller.address.street,
        city: invoice.seller.address.city,
        postal_code: invoice.seller.address.postalCode,
        country: invoice.seller.address.country,
      },
      tax_number: invoice.seller.taxId,
      vat_id: invoice.seller.vatId,
      bank_details: invoice.seller.bankDetails,
    },

    buyer: {
      name: invoice.buyer.name,
      email: invoice.buyer.email,
      address: {
        street: invoice.buyer.address.street,
        city: invoice.buyer.address.city,
        postal_code: invoice.buyer.address.postalCode,
        country: invoice.buyer.address.country,
      },
      tax_id: invoice.buyer.taxId,
      vat_id: invoice.buyer.vatId,
      company_name: invoice.buyer.companyName,
    },

    // Line items
    line_items: invoice.items.map((item) => ({
      line_id: item.itemId,
      product_name: item.description,
      unit_price: item.unitPrice,
      quantity: item.quantity,
      net_amount: item.subtotal,
      tax_rate: item.vatRate,
      discount: item.discount,
      discount_amount: item.discountAmount,
      vat_amount: item.vatAmount,
      total: item.total,
      usage_amount: item.usageAmount,
      usage_period_start: item.usagePeriodStart?.toISOString(),
      usage_period_end: item.usagePeriodEnd?.toISOString(),
    })),

    // Totals
    net_amount: invoice.taxBasisTotal,
    tax_amount: invoice.taxTotal,
    grand_total_amount: invoice.grandTotal,

    // ZUGFeRD profile
    zugferd_profile: invoice.zugferdProfile,
  };
}