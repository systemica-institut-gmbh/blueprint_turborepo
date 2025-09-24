import { z } from "zod";

/**
 * Higher-order function that creates a Zod schema accepting either a single item or array.
 * 
 * Normalizes input to always return an array. Single items are wrapped in an array.
 * 
 * @param item - The Zod schema for individual items
 * @returns Zod schema that accepts single item or array and outputs array
 * 
 * @example
 * ```ts
 * const stringArray = asArray(z.string());
 * stringArray.parse("hello"); // ["hello"]
 * stringArray.parse(["a", "b"]); // ["a", "b"]
 * stringArray.parse([]); // []
 * ```
 */
export const asArray = <T extends z.ZodTypeAny>(item: T) =>
  z.union([item, z.array(item)]).transform((v) => (Array.isArray(v) ? v : [v]));

/**
 * Higher-order function that creates a Zod schema for non-empty arrays.
 * 
 * Accepts either a single item or array, normalizes to array, and validates non-empty.
 * 
 * @param item - The Zod schema for individual items
 * @param msg - Custom error message for empty arrays (default: "At least one item is required")
 * @returns Zod schema that ensures at least one item is present
 * 
 * @example
 * ```ts
 * const nonEmptyStrings = asNonEmptyArray(z.string());
 * nonEmptyStrings.parse("hello"); // ["hello"]
 * nonEmptyStrings.parse(["a", "b"]); // ["a", "b"]
 * nonEmptyStrings.parse([]); // throws - "At least one item is required"
 * 
 * const customMessage = asNonEmptyArray(z.number(), "Need at least one number");
 * customMessage.parse([]); // throws - "Need at least one number"
 * ```
 */
export const asNonEmptyArray = <T extends z.ZodTypeAny>(
  item: T,
  msg = "At least one item is required"
) =>
  z
    .union([item, z.array(item)])
    .transform((v) => (Array.isArray(v) ? v : [v]))
    .refine((arr): arr is z.infer<T>[] => arr.length > 0, {
      message: msg,
    });
