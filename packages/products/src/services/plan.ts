import { Plan, BillingType } from "../models/plan";
import { Variant } from "../models/variant";
import { Price } from "../models/price";
import type {
  CreatePlanPayload,
  UpdatePlanPayload,
  GetPlansQueryPayload,
} from "../schemas/plan";
import type { ServiceResponse } from "../interfaces/response";
import mongoose from "mongoose";
import {
  PlanNotFoundError,
  VariantNotFoundError,
  PlanAlreadyExistsError,
  PlanInUseError,
} from "../errors/product";
import { normalizePagination, buildPaginationMeta } from "../utils/pagination";
import { toErrorMessage } from "../utils/errors";
import { resyncPriceIdsForPlan } from "../utils/idSync";

async function resolveVariant(identifier: string) {
  return Variant.findOne({
    $or: [{ _id: identifier }, { id: identifier }],
  });
}

async function resolvePlan(identifier: string) {
  return Plan.findOne({
    $or: [{ _id: identifier }, { id: identifier }],
  });
}

export async function createPlan(
  data: CreatePlanPayload,
): Promise<ServiceResponse> {
  try {
    const variant = await resolveVariant(data.variantId);
    if (!variant) {
      return {
        status: 404,
        message: new VariantNotFoundError(data.variantId).message,
      };
    }

    if (data.id) {
      const existing = await Plan.findOne({ id: data.id });
      if (existing) {
        return {
          status: 400,
          message: new PlanAlreadyExistsError(data.id).message,
        };
      }
    }

    const plan = await Plan.create({
      id: data.id,
      variantId: variant._id,
      name: data.name,
      billingType: data.billingType,
      cycleLength:
        data.billingType === BillingType.SUBSCRIPTION
          ? (data.cycleLength ?? 28)
          : data.cycleLength,
      trialDays: data.trialDays,
      cycleThreshold: data.cycleThreshold,
      exitPolicies: data.exitPolicies,
    });

    return {
      status: 201,
      message: "Plan created successfully",
      data: { plan },
    };
  } catch (error) {
    return {
      status: 400,
      message: toErrorMessage(error, "Failed to create plan"),
    };
  }
}

/**
 * Get plans with filters
 */
export async function getPlans(
  query?: GetPlansQueryPayload,
): Promise<ServiceResponse> {
  try {
    const pagination = normalizePagination(query, {
      defaultSort: "-createdAt",
    });
    const filter: Record<string, unknown> = {};

    if (query?.variantId) {
      const variant = await resolveVariant(query.variantId);
      if (!variant) {
        return {
          status: 404,
          message: new VariantNotFoundError(query.variantId).message,
        };
      }
      filter.variantId = variant._id;
    }

    if (query?.billingType) {
      filter.billingType = query.billingType;
    }

    const [plans, total] = await Promise.all([
      Plan.find(filter)
        .populate({
          path: "variantId",
          populate: { path: "productId" },
        })
        .sort(pagination.sort)
        .skip(pagination.offset)
        .limit(pagination.limit),
      Plan.countDocuments(filter),
    ]);

    return {
      status: 200,
      message: "Plans fetched successfully",
      data: { plans },
      meta: buildPaginationMeta(total, pagination),
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to fetch plans"),
    };
  }
}

/**
 * Get plan by ID (supports both _id and human-readable id)
 */
export async function getPlanById(planId: string): Promise<ServiceResponse> {
  try {
    const planDoc = await resolvePlan(planId);
    if (!planDoc) {
      return {
        status: 404,
        message: new PlanNotFoundError(planId).message,
      };
    }

    const plan = await planDoc.populate({
      path: "variantId",
      populate: {
        path: "productId",
      },
    });

    return {
      status: 200,
      message: "Plan fetched successfully",
      data: { plan },
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to fetch plan"),
    };
  }
}

/**
 * Update plan
 */
export async function updatePlan(
  planId: string,
  data: UpdatePlanPayload,
): Promise<ServiceResponse> {
  try {
    const plan = await resolvePlan(planId);
    if (!plan) {
      return {
        status: 404,
        message: new PlanNotFoundError(planId).message,
      };
    }

    const previousId = plan.id;

    if (data.name !== undefined) plan.name = data.name;
    if (data.cycleLength !== undefined) {
      plan.cycleLength = data.cycleLength;
    }
    if (data.trialDays !== undefined) plan.trialDays = data.trialDays;
    if (data.cycleThreshold !== undefined)
      plan.cycleThreshold = data.cycleThreshold;
    if (data.exitPolicies !== undefined) {
      plan.set("exitPolicies", data.exitPolicies);
    }

    await plan.save();

    if (plan.id !== previousId) {
      await resyncPriceIdsForPlan(plan);
    }

    return {
      status: 200,
      message: "Plan updated successfully",
      data: { plan },
    };
  } catch (error) {
    return {
      status: 400,
      message: toErrorMessage(error, "Failed to update plan"),
    };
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
        message: new PlanNotFoundError(planId).message,
      };
    }

    const priceCount = await Price.countDocuments({ planId: plan._id }).session(
      session,
    );
    if (priceCount > 0) {
      await session.abortTransaction();
      return {
        status: 400,
        message: new PlanInUseError(plan.id ?? String(plan._id)).message,
      };
    }

    await Plan.findByIdAndDelete(plan._id).session(session);

    await session.commitTransaction();

    return {
      status: 200,
      message: "Plan deleted successfully",
    };
  } catch (error) {
    await session.abortTransaction();
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to delete plan"),
    };
  } finally {
    await session.endSession();
  }
}
