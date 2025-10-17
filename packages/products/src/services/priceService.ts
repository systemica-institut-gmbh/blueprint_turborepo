/* eslint-disable no-useless-catch */
/* eslint-disable @typescript-eslint/no-explicit-any */
// packages/products/src/services/priceService.ts
import { Price } from "../models/price";
import { Plan } from "../models/plan";
import { getCurrentPrice as getActivePrice } from "../utils/priceCalculator";
import { checkPriceOverlap } from "../utils/validations";
import type {
  CreatePriceInput,
  UpdatePriceInput,
  GetPricesQuery,
  GetCurrentPriceQuery,
} from "../schemas/price";
import type { ServiceResponse } from "@repo/shared/interfaces/http/response";
import mongoose from "mongoose";

/**
 * Create a new price
 */
export async function createPrice(
  data: CreatePriceInput
): Promise<ServiceResponse> {
  try {
    // Validate plan exists
    const plan = await Plan.findOne({
      $or: [{ _id: data.planId }, { id: data.planId }],
    });

    if (!plan) {
      return {
        status: 404,
        message: "Plan not found",
      };
    }

    // Check if custom id is provided and already exists
    if (data.id) {
      const existing = await Price.findOne({ id: data.id });
      if (existing) {
        return {
          status: 400,
          message: `Price with id '${data.id}' already exists`,
        };
      }
    }

    // Check for overlapping date ranges
    const hasOverlap = await checkPriceOverlap(
      plan._id.toString(),
      data.currency,
      new Date(data.startDate),
      data.endDate ? new Date(data.endDate) : null
    );

    if (hasOverlap) {
      return {
        status: 400,
        message: `Price date range overlaps with existing price for currency ${data.currency}`,
      };
    }

    // Create price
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
    throw error;
  }
}

/**
 * Get all prices for a plan
 */
export async function getPricesByPlan(
  query: GetPricesQuery
): Promise<ServiceResponse> {
  try {
    const plan = await Plan.findOne({
      $or: [{ _id: query.planId }, { id: query.planId }],
    });

    if (!plan) {
      return {
        status: 404,
        message: "Plan not found",
      };
    }

    const filter: Record<string, any> = { planId: plan._id };
    if (query.currency) {
      filter.currency = query.currency.toUpperCase();
    }

    const prices = await Price.find(filter).sort({ startDate: 1 });

    return {
      status: 200,
      message: "Prices fetched successfully",
      data: { prices },
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Get price by ID (supports both _id and human-readable id)
 */
export async function getPriceById(
  priceId: string
): Promise<ServiceResponse> {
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
        message: "Price not found",
      };
    }

    return {
      status: 200,
      message: "Price fetched successfully",
      data: { price },
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Get current active price for a plan based on cycle count
 * Uses the price lookup algorithm
 */
export async function getCurrentPrice(
  query: GetCurrentPriceQuery
): Promise<ServiceResponse> {
  try {
    const plan = await Plan.findOne({
      $or: [{ _id: query.planId }, { id: query.planId }],
    });

    if (!plan) {
      return {
        status: 404,
        message: "Plan not found",
      };
    }

    const result = await getActivePrice(
      plan._id.toString(),
      query.cycleCount,
      query.currency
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
    throw error;
  }
}

/**
 * Update price
 */
export async function updatePrice(
  priceId: string,
  data: UpdatePriceInput
): Promise<ServiceResponse> {
  try {
    const price = await Price.findOne({
      $or: [{ _id: priceId }, { id: priceId }],
    });

    if (!price) {
      return {
        status: 404,
        message: "Price not found",
      };
    }

    // Check for overlapping date ranges if dates or currency changed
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
        price._id.toString()
      );

      if (hasOverlap) {
        return {
          status: 400,
          message: "Updated price would overlap with existing price",
        };
      }
    }

    // Update fields
    if (data.currency !== undefined)
      price.currency = data.currency.toUpperCase();
    if (data.price !== undefined) price.price = data.price;
    if (data.extendedPrice !== undefined)
      price.extendedPrice = data.extendedPrice;
    if (data.vat !== undefined) price.vat = data.vat;
    if (data.startDate) price.startDate = new Date(data.startDate);
    if (data.endDate !== undefined) {
      price.endDate = data.endDate ? new Date(data.endDate) : (null as any);
    }

    await price.save();

    return {
      status: 200,
      message: "Price updated successfully",
      data: { price },
    };
  } catch (error) {
    throw error;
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
        message: "Price not found",
      };
    }

    // Check if price is historical (already ended)
    const now = new Date();
    const isHistorical = price.endDate && price.endDate < now;

    if (isHistorical) {
      await session.abortTransaction();
      return {
        status: 400,
        message: "Cannot delete historical prices (already ended)",
      };
    }

    // Delete price
    await Price.findByIdAndDelete(price._id).session(session);

    await session.commitTransaction();

    return {
      status: 200,
      message: "Price deleted successfully",
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
}