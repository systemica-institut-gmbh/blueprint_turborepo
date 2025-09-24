import { z } from "zod";

/**
 * Zod schema for HTTP/HTTPS URLs with automatic normalization.
 * 
 * Features:
 * - Trims whitespace
 * - Adds https:// scheme if missing
 * - Validates only http/https protocols
 * - Normalizes hostname (lowercase + punycode)
 * - Uses WHATWG URL API for proper parsing
 * 
 * @example
 * ```ts
 * url.parse("example.com"); // "https://example.com/"
 * url.parse("http://Example.COM/path"); // "http://example.com/path"
 * url.parse("ftp://example.com"); // throws - only http/https allowed
 * ```
 */
export const url = z
  .string()
  .trim()
  .transform((s) => {
    const t = s.trim();
    // add scheme if missing
    const withScheme = /^(https?:)?\/\//i.test(t) ? t : `https://${t}`;
    const u = new URL(withScheme);
    if (!/^https?:$/i.test(u.protocol))
      throw new Error("Only http/https allowed");
    // normalize host lowercased/punycoded by URL
    u.hostname = u.hostname.toLowerCase();
    return u.toString();
  });

/**
 * Optional URL schema that treats empty strings and null/undefined as undefined.
 * 
 * Useful for form inputs where URL fields can be left empty.
 * 
 * @example
 * ```ts
 * optionalUrl.parse(""); // undefined
 * optionalUrl.parse(null); // undefined
 * optionalUrl.parse("example.com"); // "https://example.com/"
 * ```
 */
export const optionalUrl = z.preprocess((v) => {
  if (v == null || (typeof v === "string" && v.trim() === "")) return undefined;
  return v;
}, url.optional());
