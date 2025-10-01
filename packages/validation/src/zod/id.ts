import { z } from "zod";

/**
 * Branded string for Mongo ObjectId in hex form.
 * Use this in shared DTOs and anywhere that must not depend on mongoose.
 */
export type ObjectIdString = string & { readonly __brand: "ObjectIdString" };

// lowercased 24-hex string
export const objectIdStr = z
  .string()
  .trim()
  .transform((s) => s.toLowerCase())
  .refine((s) => /^[0-9a-f]{24}$/.test(s), "Invalid ObjectId")
  .transform((s) => s as ObjectIdString);

// Treat "", null, undefined as undefined
export const optionalObjectIdStr = z.preprocess(
  (v) => (v == null || String(v).trim() === "" ? undefined : v),
  objectIdStr.optional(),
);

// RFC 4122 UUID (v1–v5) as a string
export const uuidStr = z.string().uuid();

// optional uuid
export const optionalUuidStr = z.preprocess(
  (v) => (v == null || String(v).trim() === "" ? undefined : v),
  uuidStr.optional(),
);

// either objectid or uuid
export const anyIdStr = z.union([objectIdStr, uuidStr]);

// optional either objectid or uuid
export const optionalAnyIdStr = z.preprocess(
  (v) => (v == null || String(v).trim() === "" ? undefined : v),
  anyIdStr.optional(),
);

// helper for run-time validation
export function isObjectIdString(s: string): s is ObjectIdString {
  return /^[0-9a-f]{24}$/.test(s);
}
