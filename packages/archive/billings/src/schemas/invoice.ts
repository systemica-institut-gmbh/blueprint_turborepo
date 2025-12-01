import { z } from "zod";

const addressSchema = z.object({
  street: z.string(),
  city: z.string(),
  postalCode: z.string(),
  countryCode: z.string().length(2),
});

const headerSchema = z.object({
  number: z.string(),
  issueDate: z.date(),
  typeCode: z.enum(["380", "381", "384"]),
  dueDate: z.date().optional(),
  currencyCode: z.string().length(3).default("EUR"),
  buyerReference: z.string().optional(),
  specificationId: z.string(),
  note: z.string().optional(),
});

const sellerSchema = z.object({
  name: z.string(),
  vatId: z.string(),
  taxNumber: z.string(),
  address: addressSchema,
});

const buyerSchema = z.object({
  name: z.string(),
  email: z.string().email(),
  vatId: z.string().optional(),
  companyName: z.string().optional(),
  address: addressSchema,
});

const deliverySchema = z
  .object({
    name: z.string(),
    address: addressSchema,
  })
  .optional();

const paymentSchema = z.object({
  meansTypeCode: z.string().default("58"),
  terms: z.string().optional(),
  processor: z.enum(["mollie", "inhouse"]),
  bankTransfer: z
    .object({
      iban: z.string(),
      bic: z.string(),
      accountHolder: z.string(),
      bankName: z.string(),
    })
    .optional(),
});

const lineItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  quantity: z.number().positive(),
  unitCode: z.string().default("C62"),
  unitPrice: z.number(),
  discount: z.number().min(0).default(0),
  vatRate: z.number().min(0),
  netAmount: z.number(),
  vatAmount: z.number(),
  grossAmount: z.number(),
  planId: z.string().optional(),
  refundedQuantity: z.number().default(0),
  remainingQuantity: z.number(),
  usageAmount: z.number().optional(),
  usagePeriodStart: z.date().optional(),
  usagePeriodEnd: z.date().optional(),
});

const totalsSchema = z.object({
  netAmount: z.number(),
  vatAmount: z.number(),
  grossAmount: z.number(),
  prepaidTotal: z.number().default(0),
  dueAmount: z.number(),
});

const vatBreakdownSchema = z.object({
  categoryCode: z.enum(["S", "Z", "E", "AE"]),
  rate: z.number(),
  taxableAmount: z.number(),
  taxAmount: z.number(),
});

export const invoiceSchema = z.object({
  customerId: z.string(),
  userId: z.string().optional(),
  clientId: z.string().optional(),
  billingProfileId: z.string(),
  header: headerSchema,
  seller: sellerSchema,
  buyer: buyerSchema,
  delivery: deliverySchema,
  payment: paymentSchema,
  lineItems: z.array(lineItemSchema),
  totals: totalsSchema,
  vatBreakdown: z.array(vatBreakdownSchema),
  visual: z
    .object({
      contactLines: z.array(z.string()).optional(),
      footerText: z.string().optional(),
      qrCodeUrl: z.string().optional(),
    })
    .optional(),
  metadata: z.object({
    status: z.enum(["pending", "paid", "overdue", "cancelled"]),
    externalPaymentId: z.string().optional(),
    paidAt: z.date().optional(),
    paidAmount: z.number().optional(),
    pdfGenerated: z.boolean().default(false),
    pdfGeneratedAt: z.date().optional(),
    pdfUrl: z.string().optional(),
    zugferdProfile: z
      .enum(["MINIMUM", "BASIC_WL", "BASIC", "EN16931", "EXTENDED"])
      .default("EN16931"),
    creditNoteType: z.enum(["cancellation", "withdrawal"]).optional(),
    useNegativeAmounts: z.boolean().default(false),
  }),
});

export type InvoicePayload = z.infer<typeof invoiceSchema>;