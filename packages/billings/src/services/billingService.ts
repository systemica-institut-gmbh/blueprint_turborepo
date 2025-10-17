/* eslint-disable no-useless-catch */
/* eslint-disable @typescript-eslint/no-explicit-any */
// packages/billings/src/services/billingService.ts
import mongoose from "mongoose";
import { BillingProfile, BillingProfileStatus, PaymentMethod } from "../models/billingProfile";
import { Invoice, InvoiceType, InvoiceStatus } from "../models/invoice";
import { Plan, BillingType } from "@repo/products/models/plan";
import { Product } from "@repo/products/models/product";
import { Variant } from "@repo/products/models/variant";
import { getCurrentPrice } from "@repo/products/utils/priceCalculator";
import { formatAttributes } from "@repo/products/utils/validations";
import { addDays, calculateDueDate, daysSincePurchase } from "../utils/dataHelpers";
import { getOrCreateCustomerId, snapshotBuyer, snapshotSeller } from "../utils/snapshots";
import { generateInvoiceNumber } from "../utils/invoiceNumberGenerator";
import { calculateLineItem, calculateInvoiceTotals } from "../utils/rounding";
import type { ServiceResponse } from "@repo/shared/interfaces/http/response";
import type { IExitPolicy } from "@repo/products/interfaces/exitPolicy";

/**
 * Subscribe user to a plan
 */
export async function subscribe(
  userId: string,
  planId: string,
  paymentMethod: PaymentMethod,
  quantity: number = 1,
  currency: string = "EUR"
): Promise<ServiceResponse> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Check if already subscribed
    const existing = await BillingProfile.findOne({ userId, planId }).session(session);
    if (existing) {
      await session.abortTransaction();
      return {
        status: 400,
        message: "Already subscribed to this plan",
      };
    }

    // Get plan details
    const plan = await Plan.findById(planId).session(session);
    if (!plan) {
      await session.abortTransaction();
      return {
        status: 404,
        message: "Plan not found",
      };
    }

    const now = new Date();
    let billingProfile: any;
    let invoice: any = null;

    // Handle trial period
    if (plan.trialDays === -1) {
      // Forever free
      billingProfile = await BillingProfile.create(
        [
          {
            userId,
            planId,
            quantity,
            status: BillingProfileStatus.ACTIVE,
            type: plan.billingType === BillingType.USAGE ? "usage" : "subscription",
            paymentMethod,
            ...(plan.billingType === BillingType.SUBSCRIPTION
              ? {
                  subscription: {
                    cycleCount: 0,
                    nextBillingDate: null, // Never bill
                    unpaidInvoiceCount: 0,
                  },
                }
              : {
                  usage: {
                    periodStart: now,
                    accumulated: 0,
                  },
                }),
          },
        ],
        { session }
      );
    } else if (plan.trialDays > 0) {
      // Trial period
      const trialEndsAt = new Date(now);
      trialEndsAt.setDate(trialEndsAt.getDate() + plan.trialDays);

      billingProfile = await BillingProfile.create(
        [
          {
            userId,
            planId,
            quantity,
            status: BillingProfileStatus.TRIAL,
            trialEndsAt,
            type: plan.billingType === BillingType.USAGE ? "usage" : "subscription",
            paymentMethod,
            ...(plan.billingType === BillingType.SUBSCRIPTION
              ? {
                  subscription: {
                    cycleCount: 0,
                    nextBillingDate: trialEndsAt,
                    unpaidInvoiceCount: 0,
                  },
                }
              : {
                  usage: {
                    periodStart: now,
                    accumulated: 0,
                  },
                }),
          },
        ],
        { session }
      );
    } else {
      // No trial - immediate billing
      billingProfile = await BillingProfile.create(
        [
          {
            userId,
            planId,
            quantity,
            status: BillingProfileStatus.ACTIVE,
            type: plan.billingType === BillingType.USAGE ? "usage" : "subscription",
            paymentMethod,
            ...(plan.billingType === BillingType.SUBSCRIPTION
              ? {
                  subscription: {
                    cycleCount: 0,
                    nextBillingDate: addDays(now, plan.cycleLength),
                    unpaidInvoiceCount: 0,
                  },
                }
              : {
                  usage: {
                    periodStart: now,
                    accumulated: 0,
                  },
                }),
          },
        ],
        { session }
      );

      // Create first invoice
      const invoiceResult = await createInvoiceInternal(
        billingProfile[0]._id.toString(),
        currency,
        session
      );
      invoice = invoiceResult.invoice;
    }

    await session.commitTransaction();

    return {
      status: 201,
      message: "Subscription created successfully",
      data: {
        billingProfile: billingProfile[0],
        invoice,
      },
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
}

/**
 * Create invoice for billing profile (internal)
 */
async function createInvoiceInternal(
  billingProfileId: string,
  currency: string = "EUR",
  session?: mongoose.ClientSession
): Promise<{ invoice: any }> {
  const profile = await BillingProfile.findById(billingProfileId)
    .populate("planId")
    .session(session || null);

  if (!profile) {
    throw new Error("Billing profile not found");
  }

  const plan = profile.planId as any;

  // Get current price based on cycle count
  const cycleCount =
    profile.type === "subscription" ? profile.subscription!.cycleCount : 0;
  
  const priceResult = await getCurrentPrice(
    plan._id.toString(),
    cycleCount,
    currency
  );

  if (!priceResult) {
    throw new Error("No active price found for plan");
  }

  const { price, effectivePrice } = priceResult;

  // Get variant first, then product through variant
  const variant = await Variant.findById(plan.variantId).session(session || null);
  if (!variant) {
    throw new Error("Variant not found for plan");
  }

  const product = await Product.findById(variant.productId).session(session || null);
  if (!product) {
    throw new Error("Product not found for variant");
  }

  // Build description
  let description = product.name;
  description += ` - ${variant.name}`;
  if (variant.attributes) {
    description += ` (${formatAttributes(variant.attributes)})`;
  }

  // Get or create customer ID
  const customerId = await getOrCreateCustomerId(profile.userId.toString());

  // Snapshot buyer and seller
  const buyer = await snapshotBuyer(profile.userId.toString(), customerId);
  const seller = snapshotSeller();

  // Calculate line item using effective price
  const lineCalc = calculateLineItem(
    effectivePrice,
    profile.quantity,
    0, // No discount for subscriptions
    price.vat
  );

  const lineItem = {
    itemId: "1",
    planId: plan._id,
    description,
    unitPrice: effectivePrice,
    quantity: profile.quantity,
    subtotal: lineCalc.subtotal,
    discount: 0,
    discountAmount: 0,
    vatRate: price.vat,
    vatAmount: lineCalc.vatAmount,
    total: lineCalc.total,
    refundedQuantity: 0,
    remainingQuantity: profile.quantity,
  };

  // Calculate totals
  const totals = calculateInvoiceTotals([lineCalc]);

  // Generate invoice number
  const invoiceNumber = await generateInvoiceNumber(InvoiceType.INVOICE);

  const now = new Date();

  // Create invoice
  const invoice = await Invoice.create(
    [
      {
        invoiceNumber,
        customerId,
        userId: profile.userId,
        billingProfileId: profile._id,
        buyer,
        seller,
        items: [lineItem],
        ...totals,
        type: InvoiceType.INVOICE,
        typeCode: "380",
        currency: price.currency,
        issueDate: now,
        dueDate: calculateDueDate(now),
        status: InvoiceStatus.PENDING,
        paymentMethod: profile.paymentMethod,
      },
    ],
    { session: session || undefined }
  );

  return { invoice: invoice[0] };
}

/**
 * Create invoice for billing profile (public)
 */
export async function createInvoice(
  billingProfileId: string,
  currency: string = "EUR"
): Promise<ServiceResponse> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { invoice } = await createInvoiceInternal(
      billingProfileId,
      currency,
      session
    );

    // Update billing profile
    const profile = await BillingProfile.findById(billingProfileId)
      .populate("planId")
      .session(session);
    
    if (profile && profile.type === "subscription" && profile.subscription) {
      const plan = profile.planId as any;
      profile.subscription.cycleCount += 1;
      profile.subscription.nextBillingDate = addDays(new Date(), plan.cycleLength);
      await profile.save({ session });
    }

    await session.commitTransaction();

    return {
      status: 201,
      message: "Invoice created successfully",
      data: { invoice },
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
}

/**
 * Request cancellation (handles both withdrawal and cancellation)
 */
export async function requestCancellation(
  userId: string,
  billingProfileId: string,
  reason?: string
): Promise<ServiceResponse> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const profile = await BillingProfile.findOne({
      _id: billingProfileId,
      userId,
    })
      .populate("planId")
      .session(session);

    if (!profile) {
      await session.abortTransaction();
      return {
        status: 404,
        message: "Billing profile not found",
      };
    }

    const plan = profile.planId as any;
    const days = daysSincePurchase(profile);

    // Find applicable exit policies
    const withdrawalPolicy = plan.exitPolicies?.find(
      (p: IExitPolicy) => p.kind === "withdrawal"
    );
    const cancellationPolicy = plan.exitPolicies?.find(
      (p: IExitPolicy) => p.kind === "cancellation"
    );

    let cancellationType: "withdrawal" | "cancellation" | undefined;
    let fee = 0;
    let effectivePolicy: IExitPolicy | undefined;
    let refundType: string | undefined;

    // Check withdrawal window first (statutory right)
    if (withdrawalPolicy) {
      let withinWindow = false;

      if (withdrawalPolicy.window.mode === "any_time") {
        withinWindow = true;
      } else if (withdrawalPolicy.window.mode === "period") {
        const windowDays = withdrawalPolicy.window.days || 14;
        withinWindow = days <= windowDays;
      }

      if (withinWindow) {
        // Check constraints
        if (withdrawalPolicy.constraints?.consumerOnly) {
          // TODO: Check if user is consumer (not business)
          // For now, assume all users can withdraw
        }

        cancellationType = "withdrawal";
        fee = withdrawalPolicy.fee || 0;
        effectivePolicy = withdrawalPolicy;
        refundType = withdrawalPolicy.refund;
      }
    }

    // If not withdrawal, check cancellation
    if (!effectivePolicy && cancellationPolicy) {
      let withinWindow = false;

      if (cancellationPolicy.window.mode === "any_time") {
        withinWindow = true;
      } else if (cancellationPolicy.window.mode === "period") {
        const windowDays = cancellationPolicy.window.days || 30;
        withinWindow = days <= windowDays;
      }

      if (withinWindow) {
        // Check constraints
        if (cancellationPolicy.constraints?.firstCycleOnly) {
          if (profile.type === "subscription" && profile.subscription) {
            if (profile.subscription.cycleCount > 0) {
              await session.abortTransaction();
              return {
                status: 400,
                message: "Cancellation only allowed in first cycle",
              };
            }
          }
        }

        cancellationType = "cancellation";
        fee = cancellationPolicy.fee || 0;
        effectivePolicy = cancellationPolicy;
        refundType = cancellationPolicy.refund;
      }
    }

    // No applicable policy found
    if (!effectivePolicy || !cancellationType) {
      await session.abortTransaction();
      return {
        status: 400,
        message: "Outside cancellation/withdrawal window or no exit policy available",
      };
    }

    // Calculate access end date based on policy
    let accessEndsAt: Date;
    if (effectivePolicy.effective === "immediate") {
      accessEndsAt = new Date();
    } else {
      // cycle_end
      if (profile.type === "subscription" && profile.subscription) {
        accessEndsAt = profile.subscription.nextBillingDate;
      } else if (profile.type === "usage" && profile.usage) {
        accessEndsAt = addDays(profile.usage.periodStart, plan.cycleLength);
      } else {
        accessEndsAt = new Date();
      }
    }

    // Update profile
    profile.status = BillingProfileStatus.CANCELLED;
    profile.cancelledAt = new Date();
    profile.cancellationType = cancellationType;
    profile.cancellationReason = reason || "User requested cancellation";
    profile.accessEndsAt = accessEndsAt;
    await profile.save({ session });

    // Create credit note if needed (based on refund type)
    const creditNote = null;
    if (refundType === "full" || refundType === "pro_rata") {
      // TODO: Implement credit note creation
      // This requires finding the last invoice and creating a corresponding credit note
    }

    await session.commitTransaction();

    return {
      status: 200,
      message: "Cancellation processed successfully",
      data: {
        cancellationType,
        fee,
        accessEndsAt,
        refund: refundType,
        creditNote,
      },
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
}

/**
 * Get user subscriptions
 */
export async function getUserSubscriptions(
  userId: string
): Promise<ServiceResponse> {
  try {
    const profiles = await BillingProfile.find({ userId })
      .populate({
        path: "planId",
        populate: {
          path: "variantId",
          populate: {
            path: "productId",
          },
        },
      })
      .sort({ createdAt: -1 });

    return {
      status: 200,
      message: "Subscriptions fetched successfully",
      data: { subscriptions: profiles },
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Get user invoices
 */
export async function getUserInvoices(
  userId: string,
  filters?: {
    status?: InvoiceStatus;
    type?: InvoiceType;
    startDate?: Date;
    endDate?: Date;
  }
): Promise<ServiceResponse> {
  try {
    const query: any = { userId };

    if (filters?.status) {
      query.status = filters.status;
    }

    if (filters?.type) {
      query.type = filters.type;
    }

    if (filters?.startDate || filters?.endDate) {
      query.issueDate = {};
      if (filters.startDate) {
        query.issueDate.$gte = filters.startDate;
      }
      if (filters.endDate) {
        query.issueDate.$lte = filters.endDate;
      }
    }

    const invoices = await Invoice.find(query).sort({ issueDate: -1 });

    return {
      status: 200,
      message: "Invoices fetched successfully",
      data: { invoices },
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Update billing profile quantity
 */
export async function updateQuantity(
  userId: string,
  billingProfileId: string,
  newQuantity: number
): Promise<ServiceResponse> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const profile = await BillingProfile.findOne({
      _id: billingProfileId,
      userId,
    }).session(session);

    if (!profile) {
      await session.abortTransaction();
      return {
        status: 404,
        message: "Billing profile not found",
      };
    }

    if (newQuantity < 1) {
      await session.abortTransaction();
      return {
        status: 400,
        message: "Quantity must be at least 1",
      };
    }

    profile.quantity = newQuantity;
    await profile.save({ session });

    await session.commitTransaction();

    return {
      status: 200,
      message: "Quantity updated successfully",
      data: { profile },
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
}