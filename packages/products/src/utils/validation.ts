import { Price } from "../models/price";
import type { Types } from "mongoose";

export type VariantAttributeSchema = Record<string, { required?: boolean }>;

/**
 * Soft validation of variant attributes against product schema
 * Does NOT enforce - only provides warnings for UI
 *
 * @param attributes - Variant attributes to validate
 * @param schema - Product's variantAttributeSchema (optional)
 * @returns Validation result with warnings
 */
export function validateVariantAttributes(
  attributes: Record<string, unknown>,
  schema?: VariantAttributeSchema,
): { valid: boolean; warnings: string[] } {
  const warnings: string[] = [];

  if (!schema) {
    return { valid: true, warnings: [] };
  }

  // Check for missing required fields
  for (const [key, value] of Object.entries(schema)) {
    if (value.required && !(key in attributes)) {
      warnings.push(`Missing recommended field: ${key}`);
    }
  }

  // Check for extra fields
  for (const key of Object.keys(attributes)) {
    if (!(key in schema)) {
      warnings.push(`Unexpected field: ${key}`);
    }
  }

  return {
    valid: warnings.length === 0,
    warnings,
  };
}

/**
 * Check if price date range overlaps with existing prices for same currency
 *
 * @param planId - Plan ID to check
 * @param currency - Currency code
 * @param startDate - New price start date
 * @param endDate - New price end date (optional)
 * @param excludePriceId - Price ID to exclude from check (for updates)
 * @returns True if overlap found
 */
export async function checkPriceOverlap(
  planId: Types.ObjectId | string,
  currency: string,
  startDate: Date,
  endDate: Date | null | undefined,
  excludePriceId?: Types.ObjectId | string,
): Promise<boolean> {
  const query: Record<string, unknown> = {
    planId,
    currency: currency.toUpperCase(),
  };

  if (excludePriceId) {
    query._id = { $ne: excludePriceId };
  }

  const normalizedEndDate = endDate ?? new Date(8640000000000000);

  query.$or = [
    {
      startDate: { $lte: normalizedEndDate },
      endDate: { $gte: startDate },
    },
    {
      endDate: null,
      startDate: { $lte: normalizedEndDate },
    },
  ];

  const existing = await Price.findOne(query);
  return !!existing;
}

/**
 * Format variant attributes for display
 * Converts {storage: "100GB", users: 20} to "100GB storage, 20 users"
 *
 * @param attributes - Variant attributes
 * @returns Formatted string
 */
export function formatAttributes(attributes: Record<string, unknown>): string {
  return Object.entries(attributes)
    .map(([key, value]) => {
      if (typeof value === "boolean") {
        return value ? key : `no ${key}`;
      }
      if (typeof value === "number" || typeof value === "string") {
        return `${value} ${key}`;
      }
      return key;
    })
    .join(", ");
}

/**
 * Validate human-readable ID format
 *
 * @param id - ID to validate
 * @returns True if valid format
 */
export function validateHumanId(id: string): boolean {
  return /^[a-z0-9-]+$/.test(id);
}
