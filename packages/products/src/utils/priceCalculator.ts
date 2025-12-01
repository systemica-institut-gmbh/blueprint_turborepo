import { Price } from "../models/price";
import { Plan } from "../models/plan";
import { moneyDecimal } from "@repo/validation/zod/currency";

/**
 * Get the current active price for a plan based on cycle count
 *
 * Algorithm:
 * 1. Get plan to check cycleThreshold
 * 2. Query prices for planId and currency
 * 3. Filter: now >= startDate AND (endDate IS NULL OR now <= endDate)
 * 4. Sort by startDate descending (most recent first)
 * 5. Return first result
 * 6. Use price or extendedPrice based on cycleCount vs plan.cycleThreshold
 *
 * @param planId - The plan ID or human-readable id
 * @param cycleCount - Number of completed cycles
 * @param cycleThreshold - Optional plan cycle threshold
 * @param currency - Currency code
 * @returns Active price or null if not found
 */
export async function calculateCurrentPrice(
  planId: string,
  cycleCount: number = 0,
  currency: string = "EUR",
): Promise<{ price: Price; effectivePrice: number } | null> {
  const now = new Date();

  // Get plan to check cycleThreshold
  const plan = await Plan.findOne({
    $or: [{ _id: planId }, { id: planId }],
  });

  if (!plan) {
    return null;
  }

  // Find active price
  const prices = await Price.find({
    planId: plan._id,
    currency: currency.toUpperCase(),
    startDate: { $lte: now },
    $or: [{ endDate: null }, { endDate: { $gte: now } }],
  }).sort({ startDate: -1 });

  const price = prices[0];
  if (!price) {
    return null;
  }

  // Determine effective price based on cycle threshold
  const effectivePrice =
    cycleCount >= plan.cycleThreshold ? price.extendedPrice : price.price;

  return { price, effectivePrice };
}

/**
 * Get active price from an array of prices for a given date
 * Falls back to latest price if no active price found
 *
 * @param prices - Array of prices to search
 * @param date - Date to check (defaults to now)
 * @param cycleCount - Optional cycle count for extended price logic
 * @returns Price object with price value
 */
export function getPriceFromArray({
  prices,
  date,
  cycleCount,
  cycleThreshold,
}: {
  prices: Price[];
  date?: Date;
  cycleCount?: number;
  cycleThreshold?: number;
}): { price: number } {
  const now = date || new Date();

  const activePrice = prices.find(
    (p) =>
      new Date(p.startDate) <= now &&
      (!p.endDate || new Date(p.endDate) >= now),
  );

  if (!activePrice) {
    const latestPrice = [...prices].sort(
      (a, b) =>
        new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
    )[0];
    return { price: latestPrice?.price ?? 0 };
  }

  let price = activePrice.price;

  // Apply extended price logic if cycleCount is provided
  const useExtendedPrice =
    typeof cycleCount === "number" &&
    typeof cycleThreshold === "number" &&
    cycleCount >= cycleThreshold;

  if (useExtendedPrice && activePrice.extendedPrice) {
    price = activePrice.extendedPrice;
  }

  return { price };
}

/**
 * Format price for display with currency
 *
 * @param amount - Price amount
 * @param currency - Currency code (default: EUR)
 * @returns Formatted price string
 */
export function formatPrice(amount: number, currency: string = "EUR"): string {
  return moneyDecimal(amount, currency);
}

/**
 * Calculate price with VAT included
 *
 * @param netPrice - Price before VAT
 * @param vatRate - VAT percentage (e.g., 19 for 19%)
 * @returns Gross price with VAT
 */
export function calculateGrossPrice(netPrice: number, vatRate: number): number {
  const gross = netPrice * (1 + vatRate / 100);
  return Number(gross.toFixed(2));
}

/**
 * Calculate net price from gross (reverse VAT calculation)
 *
 * @param grossPrice - Price including VAT
 * @param vatRate - VAT percentage
 * @returns Net price before VAT
 */
export function calculateNetPrice(grossPrice: number, vatRate: number): number {
  const net = grossPrice / (1 + vatRate / 100);
  return Number(net.toFixed(2));
}

/**
 * Calculate total cost for a billing cycle
 *
 * @param price - Price object
 * @param cycleCount - Number of completed cycles
 * @param planCycleThreshold - Cycle threshold from plan
 * @returns Object with net, vat amount, and gross prices
 */
export function calculateCycleCost(
  price: Price,
  cycleCount: number,
  planCycleThreshold: number,
): { net: number; vatAmount: number; gross: number } {
  const net =
    cycleCount >= planCycleThreshold ? price.extendedPrice : price.price;
  const gross = calculateGrossPrice(net, price.vat);
  const vatAmount = gross - net;

  return {
    net: Number(net.toFixed(2)),
    vatAmount: Number(vatAmount.toFixed(2)),
    gross: Number(gross.toFixed(2)),
  };
}
