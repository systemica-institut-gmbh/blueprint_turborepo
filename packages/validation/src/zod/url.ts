import { z } from "zod";

/**
 * Zod schema for HTTP/HTTPS URLs with automatic normalization.
 * - Trims input
 * - Adds https:// if scheme missing
 * - Validates only http/https protocols
 * - Normalizes hostname case
 */
export const url = z
  .string()
  .trim()
  .transform((s) => {
    const t = s.trim();
    const hasAnyScheme = /^\w+:\/\//i.test(t) || /^\/\//.test(t);
    const withScheme = hasAnyScheme ? t : `https://${t}`;
    const u = new URL(withScheme);
    if (!/^https?:$/i.test(u.protocol)) {
      throw new Error("Only http/https allowed");
    }
    u.hostname = u.hostname.toLowerCase();
    return u.toString();
  })
  .pipe(z.url({ message: "Invalid URL" }));

export const optionalUrl = z.preprocess((v) => {
  if (v == null || (typeof v === "string" && v.trim() === "")) return undefined;
  return v;
}, url.optional());
