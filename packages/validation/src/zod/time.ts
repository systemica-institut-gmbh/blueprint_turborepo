import { z } from "zod";

/**
 * Zod schema for 24-hour time format (HH:MM).
 * 
 * Validates time strings in HH:MM format using 24-hour notation.
 * Hours: 00-23, Minutes: 00-59
 * 
 * @example
 * ```ts
 * timeHHMM.parse("09:30"); // "09:30"
 * timeHHMM.parse("23:59"); // "23:59"
 * timeHHMM.parse("24:00"); // throws - Use HH:MM (24h)
 * timeHHMM.parse("9:30"); // throws - Use HH:MM (24h)
 * ```
 */
export const timeHHMM = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Use HH:MM (24h)");

/**
 * Optional time schema that treats empty strings and null/undefined as undefined.
 * 
 * Useful for form inputs where time fields can be left empty.
 * 
 * @example
 * ```ts
 * optionalTimeHHMM.parse(""); // undefined
 * optionalTimeHHMM.parse(null); // undefined
 * optionalTimeHHMM.parse("14:30"); // "14:30"
 * ```
 */
export const optionalTimeHHMM = z.preprocess((v) => {
  if (v == null || (typeof v === "string" && v.trim() === "")) return undefined;
  return v;
}, timeHHMM.optional());
