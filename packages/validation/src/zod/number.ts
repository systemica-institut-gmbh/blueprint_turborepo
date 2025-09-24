import { z } from "zod";

// Coerced number with up to `maxFraction` decimals
// Accepts "12,50", "12.50", "1.234,56", "1,234.56", "1'234,56", etc.
export const decimal = (maxFraction = 2) =>
  z
    .preprocess((v) => {
      if (typeof v !== "string") return v;
      let s = v.trim().replace(/[\s_]/g, "").replace(/'/g, "");
      const hasComma = s.includes(",");
      const hasDot = s.includes(".");
      if (hasComma && hasDot) {
        const lastComma = s.lastIndexOf(",");
        const lastDot = s.lastIndexOf(".");
        const decimalSep = lastComma > lastDot ? "," : ".";
        if (decimalSep === ",") {
          s = s.replace(/\./g, "");
          s = s.replace(",", ".");
        } else {
          s = s.replace(/,/g, "");
        }
      } else if (hasComma) {
        s = s.replace(/\./g, "");
        s = s.replace(",", ".");
      }
      return s;
    }, z.coerce.number())
    .refine((n) => Number.isFinite(n), "Invalid number")
    .refine((n) => {
      const s = String(Math.abs(n));
      const idx = s.indexOf(".");
      return idx === -1 || s.length - idx - 1 <= maxFraction;
    }, `Max ${maxFraction} fraction digits`);

// Coerced integer (unformatted output number)
// Accepts 1000, "1.000", "1,000", "1 000", "1'000"
// Rejects "12,50", "1000.0", "1.00", "1,00"
export const integer = z
  .preprocess((v) => {
    if (typeof v !== "string") return v;
    const s = v.normalize("NFKC").trim();

    if (/^-?\d+$/.test(s)) return s;

    const THOUSANDS_GROUP = /^-?\d{1,3}([.,\s\u00A0\u202F']\d{3})+$/;
    if (THOUSANDS_GROUP.test(s)) {
      return s.replace(/[.,\s\u00A0\u202F']/g, "");
    }

    return "NaN";
  }, z.coerce.number())
  .refine((n) => Number.isFinite(n) && Number.isInteger(n), "Invalid integer");

export const nonNegativeInteger = integer.refine(
  (n) => n >= 0,
  "Must be non-negative"
);
export const positiveInteger = integer.refine((n) => n > 0, "Must be positive");

// Memoized Intl.NumberFormat helpers
const nfCache = new Map<string, Intl.NumberFormat>();
function getNF(locale: string, opts: Intl.NumberFormatOptions) {
  const key =
    locale +
    "|" +
    (opts.style ?? "number") +
    "|" +
    (opts.currency ?? "") +
    "|" +
    String(opts.useGrouping ?? true) +
    "|" +
    String(opts.minimumFractionDigits ?? "") +
    "|" +
    String(opts.maximumFractionDigits ?? "");
  let nf = nfCache.get(key);
  if (!nf) {
    nf = new Intl.NumberFormat(locale, opts);
    nfCache.set(key, nf);
  }
  return nf;
}

/**
 * Formats a decimal number using German locale formatting.
 * 
 * Uses German number formatting with thousands separators (periods)
 * and comma as decimal separator.
 * 
 * @param amount - The number to format
 * @param fractionDigits - Number of decimal places to display (default: 2)
 * @returns Formatted number string in German locale format
 * 
 * @example
 * ```ts
 * formatDecimalDe(1234.56); // "1.234,56"
 * formatDecimalDe(1234.5, 3); // "1.234,500"
 * formatDecimalDe(1000); // "1.000,00"
 * ```
 */
export function formatDecimalDe(amount: number, fractionDigits = 2): string {
  return getNF("de-DE", {
    useGrouping: true,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
}

/**
 * Formats an integer using German locale formatting.
 * 
 * Uses German number formatting with thousands separators (periods)
 * and no decimal places.
 * 
 * @param value - The number to format
 * @returns Formatted integer string in German locale format
 * 
 * @example
 * ```ts
 * formatIntegerDe(1234); // "1.234"
 * formatIntegerDe(1000000); // "1.000.000"
 * formatIntegerDe(42); // "42"
 * ```
 */
export function formatIntegerDe(value: number): string {
  return getNF("de-DE", {
    useGrouping: true,
    maximumFractionDigits: 0,
  }).format(value);
}
