import { z } from "zod";

// Trim, lowercase email address, punycode-encode IDN domain
function normalizeEmailLower(input: string): string {
  const s = input.trim().toLowerCase();
  const at = s.lastIndexOf("@");
  if (at === -1) return s;
  const local = s.slice(0, at);
  const domainRaw = s.slice(at + 1);
  let domainAscii = domainRaw;
  try {
    domainAscii = new URL(`http://${domainRaw}`).hostname; // punycode via WHATWG URL
  } catch {
    // leave as-is; .email() will handle invalid domains
  }
  return `${local}@${domainAscii}`;
}

/**
 * Zod schema for email addresses with normalization and length validation.
 *
 * Features:
 * - Validates email format
 * - Enforces 254 character limit (RFC 5321 standard)
 * - Normalizes to lowercase
 * - Converts international domain names to punycode
 *
 * @example
 * ```ts
 * email.parse("User@Example.COM"); // "user@example.com"
 * email.parse("test@münchen.de"); // "test@xn--mnchen-3ya.de"
 * email.parse("invalid-email"); // throws - "Invalid email address"
 * email.parse("a".repeat(250) + "@example.com"); // throws - "Email too long"
 * ```
 */
export const email = z
  .string()
  .transform(normalizeEmailLower)
  .pipe(
    z
      .email({ message: "Invalid email address" })
      .max(254, { message: "Email too long" }),
  );

/**
 * Optional email schema that treats empty strings and null/undefined as undefined.
 *
 * Useful for form inputs where email fields can be left empty.
 *
 * @example
 * ```ts
 * optionalEmail.parse(""); // undefined
 * optionalEmail.parse(null); // undefined
 * optionalEmail.parse("test@example.com"); // "test@example.com"
 * optionalEmail.parse("invalid"); // throws - "Invalid email address"
 * ```
 */
export const optionalEmail = z.preprocess((v) => {
  if (v == null) return undefined;
  const s = String(v).trim();
  return s === "" ? undefined : s;
}, email.optional());
