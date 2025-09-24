import { z } from "zod";
import { decimal } from "./number";

/**
 * Zod schema for percentage values (0-100).
 * 
 * Accepts locale-aware decimal input and validates range 0-100.
 * Supports up to 2 decimal places.
 * 
 * @example
 * ```ts
 * percent0to100.parse("50.5"); // 50.5
 * percent0to100.parse("1,234.56"); // throws - out of range
 * ```
 */
export const percent0to100 = decimal(2).refine(
  (n) => n >= 0 && n <= 100,
  "Must be between 0 and 100"
);

/**
 * Zod schema for fractional values (0-1).
 * 
 * Accepts locale-aware decimal input and validates range 0-1.
 * Supports up to 6 decimal places for precision.
 * 
 * @example
 * ```ts
 * fraction0to1.parse("0.505"); // 0.505
 * fraction0to1.parse("1.5"); // throws - out of range
 * ```
 */
export const fraction0to1 = decimal(6).refine(
  (n) => n >= 0 && n <= 1,
  "Must be between 0 and 1"
);

/**
 * Formats a percentage value using German locale formatting.
 * 
 * @param n - The percentage value to format
 * @param frac - Number of decimal places to display (default: 1)
 * @returns Formatted percentage string with German locale formatting
 * 
 * @example
 * ```ts
 * formatPercentDe(50.5); // "50,5 %"
 * formatPercentDe(33.333, 2); // "33,33 %"
 * ```
 */
export const formatPercentDe = (n: number, frac = 1) =>
  new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: frac,
    maximumFractionDigits: frac,
  }).format(n) + " %";
