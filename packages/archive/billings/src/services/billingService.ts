import mongoose from "mongoose";
import {
  BillingProfile,
  BillingProfileStatus,
  BillingProfileType,
  PaymentMethod,
} from "../models/billingProfile";
import { Invoice, InvoiceType, InvoiceStatus } from "../models/invoice";
import { Cycle, CycleStatus, CyclePaymentType } from "../models/cycle";
import {
  addDays,
  daysSincePurchase,
  buildDescription,
  buildVatBreakdown,
  calculateDueDate,
} from "../utils/dataHelpers";
import {
  getOrCreateCustomerId,
  snapshotBuyer,
  snapshotSeller,
} from "../utils/snapshots";
import { generateInvoiceNumber } from "../utils/invoiceNumberGenerator";
import { calculateLineItem, calculateInvoiceTotals } from "../utils/rounding";

/**
 * Subscribe a user to a plan
 */
export async function subscribe(
  userId: string,
  planId: string,
  paymentMethod: PaymentMethod,
  quantity: number = 1,
  currency: string = "EUR"
): Promise<{
  profile: any;
  invoice?: any;
}> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Check if user already has this subscription
    const existingProfile = await BillingProfile.findOne({
      userId,
      planId,
    });

    if (existingProfile) {
      throw new Error("User already subscribed to this plan");
    }

    // Get plan details from products package
    const { Plan } = await import("@repo/products/models/plan");
    const { Price } = await import("@repo/products/models/price");

    const plan = await Plan.findById(planId);
    if (!plan) {
      throw new Error("Plan not found");
    }

    const now = new Date();

    // Handle trial logic
    const trialDays = plan.trialDays || 0;
    let status: BillingProfileStatus;
    let nextBillingDate: Date | undefined;
    let trialEndsAt: Date | undefined;

    if (trialDays === -1) {
      // Forever free
      status = BillingProfileStatus.ACTIVE;
      nextBillingDate = undefined;
      trialEndsAt = undefined;
    } else if (trialDays > 0) {
      // Trial period
      status = BillingProfileStatus.TRIAL;
      trialEndsAt = addDays(now, trialDays);
      nextBillingDate = trialEndsAt;
    } else {
      // No trial, immediate billing
      status = BillingProfileStatus.ACTIVE;
      nextBillingDate = addDays(now, plan.cycleLength || 30);
    }

    // Create billing profile
    const [profile] = await BillingProfile.create(
      [
        {
          userId,
          planId,
          quantity,
          status,
          type: BillingProfileType.SUBSCRIPTION,
          paymentMethod,
          subscription: {
            cycleCount: 0,
            nextBillingDate,
            trialEndsAt,
            unpaidInvoiceCount: 0,
          },
        },
      ],
      { session }
    );

    let invoice;

    // Create first invoice if no trial or trial is 0
    if (trialDays === 0) {
      const result = await createInvoiceInternal(
        profile!._id.toString(),
        currency,
        session
      );
      invoice = result.invoice;
    }

    await session.commitTransaction();

    return {
      profile,
      invoice,
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Create an invoice for a billing profile
 */
export async function createInvoice(
  billingProfileId: string,
  currency: string = "EUR"
): Promise<{ invoice: any }> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const result = await createInvoiceInternal(
      billingProfileId,
      currency,
      session
    );

    await session.commitTransaction();
    return result;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Internal invoice creation logic (with session support)
 */
async function createInvoiceInternal(
  billingProfileId: string,
  currency: string = "EUR",
  session?: mongoose.ClientSession
): Promise<{ invoice: any }> {
  // Get billing profile
  const profile = await BillingProfile.findById(billingProfileId).session(
    session || null
  );
  if (!profile) {
    throw new Error("Billing profile not found");
  }

  // Get plan, variant, product, and price
  const { Plan } = await import("@repo/products/models/plan");
  const { Price } = await import("@repo/products/models/price");
  const { Variant } = await import("@repo/products/models/variant");
  const { Product } = await import("@repo/products/models/product");

  const plan = await Plan.findById(profile.planId);
  if (!plan) {
    throw new Error("Plan not found");
  }

  const variant = await Variant.findById(plan.variantId);
  if (!variant) {
    throw new Error("Variant not found");
  }

  const product = await Product.findById(variant.productId);
  if (!product) {
    throw new Error("Product not found");
  }

  // Get current price based on cycle count
  const cycleCount = profile.subscription?.cycleCount || 0;
  const prices = await Price.find({
    planId: plan._id,
    currency,
    startDate: { $lte: new Date() },
    $or: [{ endDate: null }, { endDate: { $gte: new Date() } }],
  })
    .sort({ startDate: -1 })
    .limit(1);

  if (!prices || prices.length === 0) {
    throw new Error("No valid price found for plan");
  }

  const price = prices[0];
  const cycleThreshold = plan.cycleThreshold || 0;
  const effectivePrice =
    cycleCount < cycleThreshold ? price!.price : price!.extendedPrice;

  // Determine entity type (user or client)
  const entityType = "user"; // For now, always user
  const entityId = profile.userId.toString();

  // Get or create customer ID
  const customerId = await getOrCreateCustomerId(entityType, entityId);

  // Snapshot buyer and seller
  const buyer = await snapshotBuyer(entityType, entityId, customerId);
  const seller = snapshotSeller();

  // Calculate line item
  const lineCalc = calculateLineItem(
    effectivePrice,
    profile.quantity,
    0, // discount
    price!.vat
  );

  // Build line item
  const lineItem = {
    id: "1",
    name: variant.name,
    description: buildDescription(product, variant),
    quantity: profile.quantity,
    unitCode: "C62", // Pieces
    unitPrice: effectivePrice,
    discount: 0,
    vatRate: price!.vat,
    netAmount: lineCalc.afterDiscount,
    vatAmount: lineCalc.vatAmount,
    grossAmount: lineCalc.total,
    planId: plan._id,
    refundedQuantity: 0,
    remainingQuantity: profile.quantity,
  };

  // Calculate totals and VAT breakdown
  const totals = calculateInvoiceTotals([lineCalc]);
  const vatBreakdown = buildVatBreakdown([lineItem]);

  // Generate invoice number
  const invoiceNumber = await generateInvoiceNumber("invoice");

  const now = new Date();
  const dueDate = calculateDueDate(now, 14);

  // Create invoice
  const [invoice] = await Invoice.create(
    [
      {
        customerId,
        userId: profile.userId,
        clientId: undefined,
        billingProfileId: profile._id,

        header: {
          number: invoiceNumber,
          issueDate: now,
          typeCode: InvoiceType.INVOICE,
          dueDate,
          currencyCode: currency,
          buyerReference: undefined,
          specificationId:
            "urn:cen.eu:en16931:2017#conformant#urn:factur-x.eu:1p0:en16931",
          note: undefined,
        },

        seller: {
          name: seller!.name,
          vatId: seller!.vatId,
          taxNumber: seller!.taxNumber,
          address: {
            street: seller!.address!.street,
            city: seller!.address!.city,
            postalCode: seller!.address!.postalCode,
            countryCode: seller!.address!.countryCode,
          },
        },

        buyer: {
          name: buyer!.name,
          email: buyer!.email,
          vatId: buyer!.vatId,
          companyName: buyer!.companyName,
          address: {
            street: buyer!.address!.street,
            city: buyer!.address!.city,
            postalCode: buyer!.address!.postalCode,
            countryCode: buyer!.address!.countryCode,
          },
        },

        delivery: undefined,

        payment: {
          meansTypeCode: "58", // SEPA credit transfer
          terms: "Payment within 14 days net",
          processor: profile.paymentMethod,
          bankTransfer: {
            iban: process.env.COMPANY_IBAN || "",
            bic: process.env.COMPANY_BIC || "",
            accountHolder: process.env.COMPANY_ACCOUNT_HOLDER || "",
            bankName: process.env.COMPANY_BANK_NAME || "",
          },
        },

        payee: undefined,
        precedingInvoice: undefined,

        lineItems: [lineItem],

        totals: {
          netAmount: totals.taxBasisTotal,
          vatAmount: totals.taxTotal,
          grossAmount: totals.grandTotal,
          prepaidTotal: 0,
          dueAmount: totals.grandTotal,
        },

        vatBreakdown,

        visual: {
          contactLines: [
            `Tel: ${process.env.COMPANY_PHONE || ""}`,
            `Email: ${process.env.COMPANY_EMAIL || ""}`,
            `Web: ${process.env.COMPANY_WEBSITE || ""}`,
          ],
          footerText: process.env.COMPANY_FOOTER || "",
          qrCodeUrl: undefined,
        },

        metadata: {
          status: InvoiceStatus.PENDING,
          externalPaymentId: undefined,
          paidAt: undefined,
          paidAmount: undefined,
          pdfGenerated: false,
          pdfGeneratedAt: undefined,
          pdfUrl: undefined,
          zugferdProfile: "EN16931",
          creditNoteType: undefined,
          useNegativeAmounts: false,
        },
      },
    ],
    { session }
  );

  // Update billing profile
  if (profile.subscription) {
    profile.subscription.cycleCount += 1;
    profile.subscription.nextBillingDate = addDays(
      now,
      plan.cycleLength || 30
    );
    await profile.save({ session });
  }

  return { invoice };
}

/**
 * Request cancellation of a billing profile
 */
export async function requestCancellation(
  userId: string,
  billingProfileId: string,
  reason?: string
): Promise<{
  profile: any;
  refundAmount?: number;
  accessEndsAt: Date;
}> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Get billing profile
    const profile = await BillingProfile.findOne({
      _id: billingProfileId,
      userId,
    }).session(session);

    if (!profile) {
      throw new Error("Billing profile not found");
    }

    if (profile.status === BillingProfileStatus.CANCELLED) {
      throw new Error("Subscription already cancelled");
    }

    // Get plan and exit policies
    const { Plan } = await import("@repo/products/models/plan");
    const plan = await Plan.findById(profile.planId);
    if (!plan) {
      throw new Error("Plan not found");
    }

    const exitPolicies = plan.exitPolicies || [];

    // Get first invoice to determine purchase date
    const firstInvoice = await Invoice.findOne({
      billingProfileId: profile._id,
    })
      .sort({ "header.issueDate": 1 })
      .session(session);

    if (!firstInvoice) {
      throw new Error("No invoice found for this subscription");
    }

    const purchaseDate = firstInvoice.header!.issueDate;
    const daysSince = daysSincePurchase(purchaseDate);
    const cycleCount = profile.subscription?.cycleCount || 0;

    const now = new Date();
    let cancellationType: "withdrawal" | "cancellation" | undefined;
    let accessEndsAt: Date = now;
    let refundAmount: number | undefined;

    // Check withdrawal policy first (statutory right)
    const withdrawalPolicy = exitPolicies.find((p) => p.kind === "withdrawal");
    if (withdrawalPolicy) {
      let withinWindow = false;

      if (withdrawalPolicy.window!.mode === "any_time") {
        withinWindow = true;
      } else if (
        withdrawalPolicy.window!.mode === "period" &&
        withdrawalPolicy.window!.days
      ) {
        withinWindow = daysSince <= withdrawalPolicy.window!.days;
      }

      // Check constraints
      if (withinWindow) {
        const constraints = withdrawalPolicy.constraints;
        let constraintsPassed = true;

        if (constraints?.consumerOnly) {
          // TODO: Check if user is consumer (not business)
          // For now, assume all are consumers
          constraintsPassed = true;
        }

        if (constraintsPassed) {
          cancellationType = "withdrawal";

          // Determine access end
          if (withdrawalPolicy.effective === "immediate") {
            accessEndsAt = now;
          } else {
            accessEndsAt =
              profile.subscription?.nextBillingDate || addDays(now, 30);
          }

          // Calculate refund
          if (withdrawalPolicy.refund === "full") {
            refundAmount =
              firstInvoice.totals!.grossAmount - withdrawalPolicy.fee;
          } else {
            refundAmount = 0;
          }
        }
      }
    }

    // If withdrawal doesn't apply, check cancellation policy
    if (!cancellationType) {
      const cancellationPolicy = exitPolicies.find(
        (p) => p.kind === "cancellation"
      );
      if (cancellationPolicy) {
        let withinWindow = false;

        if (cancellationPolicy.window!.mode === "any_time") {
          withinWindow = true;
        } else if (
          cancellationPolicy.window!.mode === "period" &&
          cancellationPolicy.window!.days
        ) {
          withinWindow = daysSince <= cancellationPolicy.window!.days;
        }

        // Check constraints
        if (withinWindow) {
          const constraints = cancellationPolicy.constraints;
          let constraintsPassed = true;

          if (constraints?.firstCycleOnly && cycleCount > 0) {
            constraintsPassed = false;
          }

          if (constraintsPassed) {
            cancellationType = "cancellation";

            // Determine access end
            if (cancellationPolicy.effective === "immediate") {
              accessEndsAt = now;
            } else {
              accessEndsAt =
                profile.subscription?.nextBillingDate || addDays(now, 30);
            }

            // Calculate refund
            if (cancellationPolicy.refund === "full") {
              refundAmount =
                firstInvoice.totals!.grossAmount - cancellationPolicy.fee;
            } else {
              refundAmount = 0;
            }
          }
        }
      }
    }

    if (!cancellationType) {
      throw new Error("Cancellation not allowed under current exit policies");
    }

    // Update billing profile
    await BillingProfile.findByIdAndUpdate(
      billingProfileId,
      {
        status: BillingProfileStatus.CANCELLED,
        cancelledAt: now,
        accessEndsAt: accessEndsAt,
        cancellationType: cancellationType,
        cancellationReason: reason,
      },
      { session }
    );

    // TODO: Create credit note if refund is needed
    // This would require creating a new invoice with typeCode "381" (credit note)

    await session.commitTransaction();

    return {
      profile: await BillingProfile.findById(billingProfileId),
      refundAmount,
      accessEndsAt,
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Process recurring billing (to be called by cron job)
 */
export async function processBillingCycle(): Promise<{
  processed: number;
  failed: number;
  errors: Array<{ profileId: string; error: string }>;
}> {
  const now = new Date();
  const errors: Array<{ profileId: string; error: string }> = [];
  let processed = 0;
  let failed = 0;

  // Find all profiles due for billing
  const profiles = await BillingProfile.find({
    status: { $in: [BillingProfileStatus.ACTIVE, BillingProfileStatus.TRIAL] },
    "subscription.nextBillingDate": { $lte: now },
  });

  for (const profile of profiles) {
    try {
      // If trial is ending, change status to active
      if (
        profile.status === BillingProfileStatus.TRIAL &&
        profile.subscription?.trialEndsAt &&
        profile.subscription.trialEndsAt <= now
      ) {
        profile.status = BillingProfileStatus.ACTIVE;
      }

      // Create invoice
      await createInvoice(profile._id.toString());
      processed++;
    } catch (error) {
      failed++;
      errors.push({
        profileId: profile._id.toString(),
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return {
    processed,
    failed,
    errors,
  };
}

/**
 * Mark invoice as paid
 */
export async function markInvoiceAsPaid(
  invoiceId: string,
  paymentId: string,
  paidAmount: number
): Promise<{ invoice: any }> {
  const invoice = await Invoice.findByIdAndUpdate(
    invoiceId,
    {
      "metadata.status": InvoiceStatus.PAID,
      "metadata.paidAt": new Date(),
      "metadata.paidAmount": paidAmount,
      "metadata.externalPaymentId": paymentId,
    },
    { new: true }
  );

  if (!invoice) {
    throw new Error("Invoice not found");
  }

  return { invoice };
}

/**
 * Get billing profile by ID
 */
export async function getBillingProfile(profileId: string): Promise<any> {
  const profile = await BillingProfile.findById(profileId)
    .populate("planId")
    .populate("userId");

  if (!profile) {
    throw new Error("Billing profile not found");
  }

  return profile;
}

/**
 * Get all invoices for a user
 */
export async function getUserInvoices(
  userId: string,
  options?: {
    status?: InvoiceStatus;
    limit?: number;
    skip?: number;
  }
): Promise<{ invoices: any[]; total: number }> {
  const filter: any = { userId };

  if (options?.status) {
    filter["metadata.status"] = options.status;
  }

  const [invoices, total] = await Promise.all([
    Invoice.find(filter)
      .sort({ "header.issueDate": -1 })
      .limit(options?.limit || 50)
      .skip(options?.skip || 0),
    Invoice.countDocuments(filter),
  ]);

  return { invoices, total };
}