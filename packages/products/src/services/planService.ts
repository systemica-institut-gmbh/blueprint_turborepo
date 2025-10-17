/* eslint-disable no-useless-catch */
/* eslint-disable @typescript-eslint/no-explicit-any */
// packages/products/src/services/planService.ts
import { Plan, BillingType } from "../models/plan";
import { Variant } from "../models/variant";
import { Price } from "../models/price";
import type {
  CreatePlanInput,
  UpdatePlanInput,
  GetPlansQuery,
} from "../schemas/plan";
import type { ServiceResponse } from "@repo/shared/interfaces/http/response";
import mongoose from "mongoose";

/**
 * Create a new plan
 */
export async function createPlan(
  data: CreatePlanInput
): Promise<ServiceResponse> {
  try {
    // Validate variant exists
    const variant = await Variant.findOne({
      $or: [{ _id: data.variantId }, { id: data.variantId }],
    });
    
    if (!variant) {
      return {
        status: 404,
        message: "Variant not found",
      };
    }

    // Check if custom id is provided and already exists
    if (data.id) {
      const existing = await Plan.findOne({ id: data.id });
      if (existing) {
        return {
          status: 400,
          message: `Plan with id '${data.id}' already exists`,
        };
      }
    }

    // Create plan with provided or default cycleLength
    const planData: any = {
      id: data.id,
      variantId: variant._id,
      name: data.name,
      billingType: data.billingType,
      trialDays: data.trialDays,
      cycleThreshold: data.cycleThreshold,
      exitPolicies: data.exitPolicies,
    };

    // Ensure cycleLength is set for subscriptions
    if (data.billingType === BillingType.SUBSCRIPTION) {
      planData.cycleLength = data.cycleLength || 28;
    }

    const plan = await Plan.create(planData);

    return {
      status: 201,
      message: "Plan created successfully",
      data: { plan },
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Get all plans with filters
 */
export async function getAllPlans(
  query: GetPlansQuery
): Promise<ServiceResponse> {
  try {
    const filter: any = {};

    if (query.variantId) {
      // Support both _id and human-readable id
      const variant = await Variant.findOne({
        $or: [{ _id: query.variantId }, { id: query.variantId }],
      });
      
      if (variant) {
        filter.variantId = variant._id;
      } else {
        return {
          status: 404,
          message: "Variant not found",
        };
      }
    }

    if (query.billingType) {
      filter.billingType = query.billingType;
    }

    const plans = await Plan.find(filter)
      .populate({
        path: "variantId",
        populate: {
          path: "productId",
        },
      })
      .sort({ createdAt: -1 });

    return {
      status: 200,
      message: "Plans fetched successfully",
      data: { plans },
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Get plan by ID (supports both _id and human-readable id)
 */
export async function getPlanById(planId: string): Promise<ServiceResponse> {
  try {
    const plan = await Plan.findOne({
      $or: [{ _id: planId }, { id: planId }],
    }).populate({
      path: "variantId",
      populate: {
        path: "productId",
      },
    });

    if (!plan) {
      return {
        status: 404,
        message: "Plan not found",
      };
    }

    return {
      status: 200,
      message: "Plan fetched successfully",
      data: { plan },
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Get plans by variant (with optional billing type filter)
 */
export async function getPlansByVariant(
  variantId: string,
  billingType?: BillingType
): Promise<ServiceResponse> {
  try {
    const variant = await Variant.findOne({
      $or: [{ _id: variantId }, { id: variantId }],
    });
    
    if (!variant) {
      return {
        status: 404,
        message: "Variant not found",
      };
    }

    const filter: any = { variantId: variant._id };
    if (billingType) {
      filter.billingType = billingType;
    }

    const plans = await Plan.find(filter).populate("variantId");

    return {
      status: 200,
      message: "Plans fetched successfully",
      data: { plans },
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Update plan
 */
export async function updatePlan(
  planId: string,
  data: UpdatePlanInput
): Promise<ServiceResponse> {
  try {
    const plan = await Plan.findOne({
      $or: [{ _id: planId }, { id: planId }],
    });

    if (!plan) {
      return {
        status: 404,
        message: "Plan not found",
      };
    }

    // Update fields
    if (data.name !== undefined) plan.name = data.name;
    if (data.cycleLength !== undefined) plan.cycleLength = data.cycleLength;
    if (data.trialDays !== undefined) plan.trialDays = data.trialDays;
    if (data.cycleThreshold !== undefined)
      plan.cycleThreshold = data.cycleThreshold;
    if (data.exitPolicies !== undefined)
      plan.exitPolicies = data.exitPolicies as any;

    await plan.save();

    return {
      status: 200,
      message: "Plan updated successfully",
      data: { plan },
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Delete plan
 */
export async function deletePlan(planId: string): Promise<ServiceResponse> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const plan = await Plan.findOne({
      $or: [{ _id: planId }, { id: planId }],
    }).session(session);

    if (!plan) {
      await session.abortTransaction();
      return {
        status: 404,
        message: "Plan not found",
      };
    }

    // Check if plan is in use (has prices)
    const priceCount = await Price.countDocuments({ planId: plan._id }).session(
      session
    );
    if (priceCount > 0) {
      await session.abortTransaction();
      return {
        status: 400,
        message: "Cannot delete plan with existing prices. Delete prices first.",
      };
    }

    // Delete plan
    await Plan.findByIdAndDelete(plan._id).session(session);

    await session.commitTransaction();

    return {
      status: 200,
      message: "Plan deleted successfully",
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
}