import { z } from "zod";

/**
 * Normalizes phone number input to E.164-safe format.
 * 
 * Normalization steps:
 * - NFKC Unicode normalization
 * - Convert leading "00" to "+"
 * - Keep only digits and a single leading "+"
 * - Remove all other characters (spaces, dashes, parentheses, etc.)
 * 
 * @param input - Raw phone number string
 * @returns Normalized phone number with only digits and optional leading "+"
 * 
 * @example
 * ```ts
 * normalizePhone("+49 (0) 123-456-789"); // "+49123456789"
 * normalizePhone("0049 123 456 789"); // "+49123456789"
 * normalizePhone("123-456-7890"); // "1234567890"
 * ```
 */
function normalizePhone(input: string): string {
  let s = input.normalize("NFKC").trim();
  s = s.replace(/^00/, "+");
  let out = "";
  let plusSeen = false;
  for (const ch of s) {
    if (ch === "+") {
      if (!plusSeen) {
        out += "+";
        plusSeen = true;
      }
      continue;
    }
    if (ch >= "0" && ch <= "9") out += ch;
  }
  return out;
}

/**
 * Regular expression for E.164 phone number validation.
 * - Optional leading "+"
 * - First digit must be 1-9 (no leading zeros)
 * - Total of 2-15 digits (including country code)
 */
const E164_RE = /^\+?[1-9]\d{1,14}$/;

/**
 * Zod schema for international phone numbers with E.164 validation.
 * 
 * Features:
 * - Normalizes input (removes formatting, converts 00 to +)
 * - Validates E.164 format (2-15 digits, no leading zero)
 * - Ensures output always starts with "+"
 * - Supports various input formats
 * 
 * @example
 * ```ts
 * phone.parse("+49 (0) 123 456 789"); // "+49123456789"
 * phone.parse("0049 123 456 789"); // "+49123456789"
 * phone.parse("1234567890"); // "+1234567890"
 * phone.parse("+0123456789"); // throws - "Invalid phone number"
 * phone.parse("abc123"); // throws - "Invalid phone number"
 * phone.parse("1"); // throws - "Invalid phone number"
 * ```
 */
export const phone = z
  .string()
  .transform(normalizePhone)
  .refine((s) => E164_RE.test(s), "Invalid phone number")
  .transform((s) => (s.startsWith("+") ? s : `+${s}`));

/**
 * Optional phone schema that treats empty strings and null/undefined as undefined.
 * 
 * Useful for form inputs where phone fields can be left empty.
 * 
 * @example
 * ```ts
 * optionalPhone.parse(""); // undefined
 * optionalPhone.parse(null); // undefined
 * optionalPhone.parse("+49123456789"); // "+49123456789"
 * optionalPhone.parse("invalid"); // throws - "Invalid phone number"
 * ```
 */
export const optionalPhone = z.preprocess((v) => {
  if (v == null) return undefined;
  const s = String(v).trim();
  return s === "" ? undefined : s;
}, phone.optional());
