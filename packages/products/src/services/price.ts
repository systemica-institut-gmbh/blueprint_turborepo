import { Price } from "../models/price";
import { Plan } from "../models/plan";
import { calculateCurrentPrice as getActivePrice } from "../utils/priceCalculator";
import { checkPriceOverlap } from "../utils/validation";
import type {
  CreatePricePayload,
  UpdatePricePayload,
  GetPricesQueryPayload,
  GetCurrentPriceQueryPayload,
} from "../schemas/price";
import type { ServiceResponse } from "../interfaces/response";
import mongoose from "mongoose";
import {
  PlanNotFoundError,
  PriceNotFoundError,
  PriceOverlapError,
  PriceAlreadyExistsError,
  PriceHistoricalError,
} from "../errors/product";
import { normalizePagination, buildPaginationMeta } from "../utils/pagination";
import { toErrorMessage } from "../utils/errors";

async function resolvePlan(identifier: string) {
  return Plan.findOne({
    $or: [{ _id: identifier }, { id: identifier }],
  });
}

/**
 * Create a new price
 */
export async function createPrice(
  data: CreatePricePayload,
): Promise<ServiceResponse> {
  try {
    const plan = await resolvePlan(data.planId);
    if (!plan) {
      return {
        status: 404,
        message: new PlanNotFoundError(data.planId).message,
      };
    }

    if (data.id) {
      const existing = await Price.findOne({ id: data.id });
      if (existing) {
        return {
          status: 400,
          message: new PriceAlreadyExistsError(data.id).message,
        };
      }
    }

    const hasOverlap = await checkPriceOverlap(
      plan._id.toString(),
      data.currency,
      new Date(data.startDate),
      data.endDate ? new Date(data.endDate) : null,
    );

    if (hasOverlap) {
      return {
        status: 400,
        message: new PriceOverlapError(plan.id ?? data.planId, data.currency)
          .message,
      };
    }

    const price = await Price.create({
      id: data.id,
      planId: plan._id,
      currency: data.currency.toUpperCase(),
      price: data.price,
      extendedPrice: data.extendedPrice,
      vat: data.vat,
      startDate: new Date(data.startDate),
      endDate: data.endDate ? new Date(data.endDate) : null,
    });

    return {
      status: 201,
      message: "Price created successfully",
      data: { price },
    };
  } catch (error) {
    return {
      status: 400,
      message: toErrorMessage(error, "Failed to create price"),
    };
  }
}

/**
 * Get prices (filtered by planId and optionally currency)
 */
export async function getPrices(
  query: GetPricesQueryPayload,
): Promise<ServiceResponse> {
  try {
    const plan = await resolvePlan(query.planId);
    if (!plan) {
      return {
        status: 404,
        message: new PlanNotFoundError(query.planId).message,
      };
    }

    const pagination = normalizePagination(query, {
      defaultSort: "-startDate",
    });
    const filter: Record<string, unknown> = { planId: plan._id };
    if (query.currency) {
      filter.currency = query.currency.toUpperCase();
    }

    const [prices, total] = await Promise.all([
      Price.find(filter)
        .sort(pagination.sort)
        .skip(pagination.offset)
        .limit(pagination.limit),
      Price.countDocuments(filter),
    ]);

    return {
      status: 200,
      message: "Prices fetched successfully",
      data: { prices },
      meta: buildPaginationMeta(total, pagination),
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to fetch prices"),
    };
  }
}

/**
 * Get price by ID (supports both _id and human-readable id)
 */
export async function getPriceById(priceId: string): Promise<ServiceResponse> {
  try {
    const price = await Price.findOne({
      $or: [{ _id: priceId }, { id: priceId }],
    }).populate({
      path: "planId",
      populate: {
        path: "variantId",
        populate: {
          path: "productId",
        },
      },
    });

    if (!price) {
      return {
        status: 404,
        message: new PriceNotFoundError(priceId).message,
      };
    }

    return {
      status: 200,
      message: "Price fetched successfully",
      data: { price },
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to fetch price"),
    };
  }
}

/**
 * Get current active price for a plan based on cycle count
 * Uses the price lookup algorithm
 */
export async function getCurrentPrice(
  query: GetCurrentPriceQueryPayload,
): Promise<ServiceResponse> {
  try {
    const plan = await resolvePlan(query.planId);
    if (!plan) {
      return {
        status: 404,
        message: new PlanNotFoundError(query.planId).message,
      };
    }

    const result = await getActivePrice(
      plan._id.toString(),
      query.cycleCount,
      query.currency,
    );

    if (!result) {
      return {
        status: 404,
        message:
          "No active price found for this plan, cycle count, and currency",
      };
    }

    return {
      status: 200,
      message: "Current price fetched successfully",
      data: {
        price: result.price,
        effectivePrice: result.effectivePrice,
        cycleCount: query.cycleCount,
        cycleThreshold: plan.cycleThreshold,
      },
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to fetch current price"),
    };
  }
}

/**
 * Update price
 */
export async function updatePrice(
  priceId: string,
  data: UpdatePricePayload,
): Promise<ServiceResponse> {
  try {
    const price = await Price.findOne({
      $or: [{ _id: priceId }, { id: priceId }],
    });

    if (!price) {
      return {
        status: 404,
        message: new PriceNotFoundError(priceId).message,
      };
    }

    if (data.startDate || data.endDate !== undefined || data.currency) {
      const startDate = data.startDate
        ? new Date(data.startDate)
        : price.startDate;
      const endDate =
        data.endDate !== undefined
          ? data.endDate
            ? new Date(data.endDate)
            : null
          : price.endDate;
      const currency = data.currency
        ? data.currency.toUpperCase()
        : price.currency;

      const hasOverlap = await checkPriceOverlap(
        price.planId.toString(),
        currency,
        startDate,
        endDate,
        price._id.toString(),
      );

      if (hasOverlap) {
        return {
          status: 400,
          message: new PriceOverlapError(price.planId.toString(), currency)
            .message,
        };
      }
    }

    if (data.currency !== undefined)
      price.currency = data.currency.toUpperCase();
    if (data.price !== undefined) price.price = data.price;
    if (data.extendedPrice !== undefined)
      price.extendedPrice = data.extendedPrice;
    if (data.vat !== undefined) price.vat = data.vat;
    if (data.startDate) price.startDate = new Date(data.startDate);
    if (data.endDate !== undefined) {
      price.set("endDate", data.endDate ? new Date(data.endDate) : null);
    }

    await price.save();

    return {
      status: 200,
      message: "Price updated successfully",
      data: { price },
    };
  } catch (error) {
    return {
      status: 400,
      message: toErrorMessage(error, "Failed to update price"),
    };
  }
}

/**
 * Delete price
 */
export async function deletePrice(priceId: string): Promise<ServiceResponse> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const price = await Price.findOne({
      $or: [{ _id: priceId }, { id: priceId }],
    }).session(session);
    if (!price) {
      await session.abortTransaction();
      return {
        status: 404,
        message: new PriceNotFoundError(priceId).message,
      };
    }

    const now = new Date();
    const isHistorical = price.endDate && price.endDate < now;

    if (isHistorical) {
      await session.abortTransaction();
      return {
        status: 400,
        message: new PriceHistoricalError(priceId).message,
      };
    }

    await Price.findByIdAndDelete(price._id).session(session);

    await session.commitTransaction();

    return {
      status: 200,
      message: "Price deleted successfully",
    };
  } catch (error) {
    await session.abortTransaction();
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to delete price"),
    };
  } finally {
    await session.endSession();
  }
}
