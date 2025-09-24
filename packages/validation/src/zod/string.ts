import { z } from "zod";

/**
 * Zod schema for strings with automatic trimming.
 * 
 * Removes leading and trailing whitespace. Empty strings are preserved.
 * 
 * @example
 * ```ts
 * trimmedString.parse("  hello  "); // "hello"
 * trimmedString.parse(""); // ""
 * trimmedString.parse("   "); // ""
 * ```
 */
export const trimmedString = z.string().trim();

/**
 * Zod schema for non-empty trimmed strings.
 * 
 * Trims whitespace and validates that the result is not empty.
 * 
 * @example
 * ```ts
 * nonEmptyString.parse("  hello  "); // "hello"
 * nonEmptyString.parse(""); // throws - "String must contain at least 1 character(s)"
 * nonEmptyString.parse("   "); // throws - "String must contain at least 1 character(s)"
 * ```
 */
export const nonEmptyString = z.string().trim().min(1);

/**
 * Optional string schema that treats empty/whitespace strings as undefined.
 * 
 * If provided, the string must be non-empty after trimming.
 * Useful for form inputs where empty fields should be treated as undefined.
 * 
 * @example
 * ```ts
 * optionalNonEmptyString.parse("hello"); // "hello"
 * optionalNonEmptyString.parse(""); // undefined
 * optionalNonEmptyString.parse("   "); // undefined
 * optionalNonEmptyString.parse(null); // undefined
 * ```
 */
export const optionalNonEmptyString = z.preprocess((v) => {
  if (v == null) return undefined;
  const s = String(v).trim();
  return s === "" ? undefined : s;
}, z.string().min(1).optional());

/**
 * Zod schema that accepts either a string or string array and normalizes to array.
 * 
 * Features:
 * - Converts single strings to arrays
 * - Trims all strings
 * - Removes empty strings
 * - Removes duplicates
 * 
 * @example
 * ```ts
 * stringOrStringArray.parse("hello"); // ["hello"]
 * stringOrStringArray.parse(["a", "b", "a"]); // ["a", "b"]
 * stringOrStringArray.parse([" hello ", "", "world "]); // ["hello", "world"]
 * ```
 */
export const stringOrStringArray = z
  .union([z.string(), z.array(z.string())])
  .transform((v) => (Array.isArray(v) ? v : [v]))
  .transform((arr) =>
    Array.from(new Set(arr.map((s) => s.trim()).filter(Boolean)))
  );

/**
 * Higher-order function that wraps a schema to treat empty strings as undefined.
 * 
 * Converts empty/whitespace-only strings to undefined before validation.
 * Makes the wrapped schema optional.
 * 
 * @param schema - The Zod schema to wrap
 * @returns Optional version of the schema that treats empty strings as undefined
 * 
 * @example
 * ```ts
 * const optionalEmail = emptyToUndef(z.string().email());
 * optionalEmail.parse("test@example.com"); // "test@example.com"
 * optionalEmail.parse(""); // undefined
 * optionalEmail.parse("   "); // undefined
 * optionalEmail.parse("invalid"); // throws - "Invalid email"
 * ```
 */
export const emptyToUndef = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(
    (v) =>
      v == null
        ? undefined
        : typeof v === "string" && v.trim() === ""
          ? undefined
          : v,
    schema.optional()
  );
