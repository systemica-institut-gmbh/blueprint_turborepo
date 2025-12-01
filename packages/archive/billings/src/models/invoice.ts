import { model, Schema, type InferSchemaType } from "mongoose";
import { applyDataRetentionPlugin } from "@repo/plugins/data-retention";

// ADD: Enums for invoice
export enum InvoiceType {
  INVOICE = "380",
  CREDIT_NOTE = "381",
  CANCELLATION_INVOICE = "384",
}

export enum InvoiceStatus {
  PENDING = "pending",
  PAID = "paid",
  OVERDUE = "overdue",
  CANCELLED = "cancelled",
  ESCALATED = "escalated",
}

// EN16931 compliant invoice structure
const schema = new Schema({
  // ========== TOP-LEVEL IDENTIFIERS (for querying) ==========
  customerId: {
    type: String,
    required: true,
    index: true,
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    index: true,
  },
  clientId: {
    type: Schema.Types.ObjectId,
    ref: "Client",
    index: true,
  },
  billingProfileId: {
    type: Schema.Types.ObjectId,
    ref: "BillingProfile",
    index: true,
  },

  // ========== HEADER (EN16931 Core) ==========
  header: {
    number: {
      type: String,
      required: true,
      unique: true,
    },
    issueDate: {
      type: Date,
      required: true,
    },
    typeCode: {
      type: String,
      enum: ["380", "381", "384"], // Invoice, Credit Note, Cancellation Invoice
      required: true,
    },
    dueDate: {
      type: Date,
    },
    currencyCode: {
      type: String,
      default: "EUR",
      uppercase: true,
    },
    buyerReference: {
      type: String, // Order number
    },
    specificationId: {
      type: String,
      default:
        "urn:cen.eu:en16931:2017#conformant#urn:factur-x.eu:1p0:en16931",
    },
    note: {
      type: String,
    },
  },

  // ========== SELLER (EN16931) ==========
  seller: {
    name: {
      type: String,
      required: true,
    },
    vatId: {
      type: String,
      required: true,
    },
    taxNumber: {
      type: String,
      required: true,
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: { type: String, required: true },
      countryCode: { type: String, required: true },
    },
  },

  // ========== BUYER (EN16931) ==========
  buyer: {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    vatId: {
      type: String,
    },
    companyName: {
      type: String,
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: { type: String, required: true },
      countryCode: { type: String, required: true },
    },
  },

  // ========== DELIVERY (EN16931, Optional) ==========
  delivery: {
    name: String,
    address: {
      street: String,
      city: String,
      postalCode: String,
      countryCode: String,
    },
  },

  // ========== PAYMENT (EN16931) ==========
  payment: {
    meansTypeCode: {
      type: String,
      default: "58", // SEPA credit transfer
    },
    terms: {
      type: String,
    },
    processor: {
      type: String,
      enum: ["mollie", "inhouse"],
      required: true,
    },
    bankTransfer: {
      iban: String,
      bic: String,
      accountHolder: String,
      bankName: String,
    },
  },

  // ========== PAYEE (EN16931, Optional) ==========
  payee: {
    name: String,
    legalRegistrationId: String,
    identifier: String,
  },

  // ========== PRECEDING INVOICE (EN16931) ==========
  precedingInvoice: {
    id: String,
    issueDate: Date,
  },

  // ========== LINE ITEMS (EN16931 + Business Logic) ==========
  lineItems: [
    {
      // EN16931 fields
      id: { type: String, required: true },
      name: { type: String, required: true },
      description: { type: String, required: true },
      quantity: { type: Number, required: true },
      unitCode: { type: String, default: "C62" }, // UN/CEFACT
      unitPrice: { type: Number, required: true },
      discount: { type: Number, default: 0 },
      vatRate: { type: Number, required: true },
      netAmount: { type: Number, required: true },
      vatAmount: { type: Number, required: true },
      grossAmount: { type: Number, required: true },

      // Business logic fields (kept here for ZUGFeRD extensions)
      planId: {
        type: Schema.Types.ObjectId,
        ref: "Plan",
      },
      refundedQuantity: {
        type: Number,
        default: 0,
      },
      remainingQuantity: {
        type: Number,
        required: true,
      },
      usageAmount: Number,
      usagePeriodStart: Date,
      usagePeriodEnd: Date,
    },
  ],

  // ========== TOTALS (EN16931) ==========
  totals: {
    netAmount: {
      type: Number,
      required: true,
    },
    vatAmount: {
      type: Number,
      required: true,
    },
    grossAmount: {
      type: Number,
      required: true,
    },
    prepaidTotal: {
      type: Number,
      default: 0,
    },
    dueAmount: {
      type: Number,
      required: true,
    },
  },

  // ========== VAT BREAKDOWN (EN16931) ==========
  vatBreakdown: [
    {
      categoryCode: {
        type: String,
        enum: ["S", "Z", "E", "AE"], // Standard, Zero, Exempt, Reverse charge
        required: true,
      },
      rate: {
        type: Number,
        required: true,
      },
      taxableAmount: {
        type: Number,
        required: true,
      },
      taxAmount: {
        type: Number,
        required: true,
      },
    },
  ],

  // ========== VISUAL (Presentation) ==========
  visual: {
    contactLines: [String],
    footerText: String,
    qrCodeUrl: String,
  },

  // ========== METADATA (Internal) ==========
  metadata: {
    status: {
      type: String,
      enum: ["pending", "paid", "overdue", "cancelled"],
      required: true,
    },
    externalPaymentId: String,
    paidAt: Date,
    paidAmount: Number,
    pdfGenerated: {
      type: Boolean,
      default: false,
    },
    pdfGeneratedAt: Date,
    pdfUrl: String,
    zugferdProfile: {
      type: String,
      enum: ["MINIMUM", "BASIC_WL", "BASIC", "EN16931", "EXTENDED"],
      default: "EN16931",
    },
    creditNoteType: {
      type: String,
      enum: ["cancellation", "withdrawal"],
    },
    useNegativeAmounts: {
      type: Boolean,
      default: false,
    },
  },
  // Removed: isArchived, archivedAt, deleteAt (will use plugin)
  // Removed: timestamps: true (will be added via plugin later)
});

// Validation: one of userId OR clientId required
schema.pre("save", function (next) {
  if (!this.userId && !this.clientId) {
    return next(new Error("Either userId or clientId must be provided"));
  }
  if (this.userId && this.clientId) {
    return next(new Error("Cannot have both userId and clientId"));
  }
  next();
});

// Apply data retention plugin
schema.plugin(applyDataRetentionPlugin, {
  retentionDays: 30,
});

export type Invoice = InferSchemaType<typeof schema>;
export const Invoice = model("Invoice", schema);