import { z } from 'zod';

/**
 * String values that are considered truthy.
 */
const TRUEY = new Set(['true', '1', 'yes', 'y', 'on']);

/**
 * String values that are considered falsy.
 */
const FALSEY = new Set(['false', '0', 'no', 'n', 'off']);

/**
 * Zod schema for flexible boolean parsing.
 * 
 * Converts various input types to boolean:
 * - Booleans: passed through as-is
 * - Numbers: 0 = false, non-zero = true
 * - Strings: case-insensitive parsing of common boolean representations
 *   - Truthy: "true", "1", "yes", "y", "on"
 *   - Falsy: "false", "0", "no", "n", "off"
 * 
 * @example
 * ```ts
 * bool.parse(true); // true
 * bool.parse("YES"); // true
 * bool.parse("1"); // true
 * bool.parse(1); // true
 * bool.parse("false"); // false
 * bool.parse(0); // false
 * bool.parse("invalid"); // throws - "Expected boolean, received string"
 * ```
 */
export const bool = z.preprocess((v) => {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') {
    const s = v.trim().toLowerCase();
    if (TRUEY.has(s)) return true;
    if (FALSEY.has(s)) return false;
  }
  return v;
}, z.boolean());

/**
 * Optional boolean schema that treats empty strings and null/undefined as undefined.
 * 
 * Useful for form inputs where boolean fields can be left empty.
 * 
 * @example
 * ```ts
 * optionalBool.parse(""); // undefined
 * optionalBool.parse(null); // undefined
 * optionalBool.parse("true"); // true
 * optionalBool.parse("false"); // false
 * optionalBool.parse("invalid"); // throws - "Expected boolean, received string"
 * ```
 */
export const optionalBool = z.preprocess((v) => {
  if (v == null || (typeof v === 'string' && v.trim() === '')) return undefined;
  return v;
}, bool.optional());
