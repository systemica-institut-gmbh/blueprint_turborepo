import { z } from 'zod';
import { decimal, integer, formatDecimalDe, formatIntegerDe } from './number';

/**
 * Zod schema for monetary amounts with 2 decimal places.
 * 
 * Accepts locale-aware decimal input and validates up to 2 fraction digits.
 * 
 * @example
 * ```ts
 * money.parse("1,234.56"); // 1234.56
 * money.parse("1.234,56"); // 1234.56
 * ```
 */
export const money = decimal(2);

/**
 * Zod schema for monetary amounts rounded to 2 decimal places.
 * 
 * Same as money schema but ensures output is rounded to exactly 2 decimals.
 * 
 * @example
 * ```ts
 * moneyRounded.parse("1234.567"); // 1234.57
 * moneyRounded.parse("1234.561"); // 1234.56
 * ```
 */
export const moneyRounded = money.transform((n) => Number(n.toFixed(2)));

/**
 * Zod schema for integer monetary amounts (e.g., cents).
 * 
 * Validates integer values for monetary calculations.
 * 
 * @example
 * ```ts
 * moneyIntegerSchema.parse("1000"); // 1000
 * moneyIntegerSchema.parse("12.5"); // throws - "Invalid integer"
 * ```
 */
export const moneyIntegerSchema = integer;                          

/**
 * Zod schema for ISO 4217 currency codes.
 * 
 * Validates and normalizes 3-letter currency codes to uppercase.
 * 
 * @example
 * ```ts
 * currencyCode.parse("eur"); // "EUR"
 * currencyCode.parse("USD"); // "USD"
 * currencyCode.parse("invalid"); // throws - "Invalid currency code"
 * ```
 */
export const currencyCode = z
.string()
.trim()
.transform((s) => s.toUpperCase())
.refine((s) => /^[A-Z]{3}$/.test(s), {
  message: "Invalid currency code",
});

/**
 * Formats a monetary amount using German locale formatting.
 * 
 * @param amount - The monetary amount to format
 * @param code - Optional currency code to append
 * @param fractionDigits - Number of decimal places (default: 2)
 * @returns Formatted monetary string in German locale format
 * 
 * @example
 * ```ts
 * moneyDecimal(1234.56); // "1.234,56"
 * moneyDecimal(1234.56, "EUR"); // "1.234,56 EUR"
 * moneyDecimal(1234.5, "USD", 3); // "1.234,500 USD"
 * ```
 */
export function moneyDecimal(amount: number, code?: string, fractionDigits = 2): string {
  const base = formatDecimalDe(amount, fractionDigits);             // "1.000,00"
  return code ? `${base} ${code.toUpperCase()}` : base;             // "1.000,00 EUR"
}

/**
 * Formats an integer monetary amount using German locale formatting.
 * 
 * @param value - The integer monetary value to format
 * @param code - Optional currency code to append
 * @returns Formatted monetary string in German locale format
 * 
 * @example
 * ```ts
 * moneyInteger(1234); // "1.234"
 * moneyInteger(1234, "EUR"); // "1.234 EUR"
 * moneyInteger(1000000, "USD"); // "1.000.000 USD"
 * ```
 */
export function moneyInteger(value: number, code?: string): string {
  const base = formatIntegerDe(value);                              // "1.000"
  return code ? `${base} ${code.toUpperCase()}` : base;             // "1.000 EUR"
}