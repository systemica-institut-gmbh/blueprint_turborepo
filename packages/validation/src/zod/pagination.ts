import { z } from "zod";
import { integer } from "./number";
import { optionalNonEmptyString } from "./string";

/**
 * Configuration options for pagination schema.
 */
type Opts = {
  /** Default number of items per page (default: 20) */
  defaultLimit?: number;
  /** Maximum allowed items per page (default: 100) */
  maxLimit?: number;
  /** List of allowed sort fields (e.g., ['createdAt', 'amount', 'invoiceNumber']) */
  allowedSort?: readonly string[];
};

/**
 * Creates a Zod schema for pagination parameters with configurable limits and sorting.
 * 
 * Features:
 * - Validates limit (1 to maxLimit, defaults to defaultLimit)
 * - Validates offset (non-negative, defaults to 0)
 * - Optional sort field validation with ascending/descending support
 * - Configurable allowed sort fields for security
 * 
 * Sort format:
 * - "field" for ascending order
 * - "-field" for descending order
 * 
 * @param opts - Configuration options for pagination limits and allowed sort fields
 * @returns Zod schema that validates pagination parameters
 * 
 * @example
 * ```ts
 * // Basic pagination (no sort validation)
 * const basicPagination = pagination();
 * basicPagination.parse({ limit: 10, offset: 20, sort: "any-field" });
 * // { limit: 10, offset: 20, sort: "any-field" }
 * 
 * // With custom limits
 * const customPagination = pagination({ defaultLimit: 50, maxLimit: 200 });
 * customPagination.parse({}); // { limit: 50, offset: 0, sort: undefined }
 * customPagination.parse({ limit: 250 }); // throws - "Must be at most 200"
 * 
 * // With allowed sort fields
 * const sortPagination = pagination({ 
 *   allowedSort: ['createdAt', 'amount', 'name'] 
 * });
 * sortPagination.parse({ sort: "createdAt" }); // { limit: 20, offset: 0, sort: "createdAt" }
 * sortPagination.parse({ sort: "-amount" }); // { limit: 20, offset: 0, sort: "-amount" }
 * sortPagination.parse({ sort: "invalid" }); // throws - "Invalid sort field"
 * 
 * // Error cases
 * basicPagination.parse({ limit: 0 }); // throws - "Must be at least 1"
 * basicPagination.parse({ offset: -1 }); // throws - "Must be at least 0"
 * ```
 */
export const pagination = (opts: Opts = {}) => {
  const defLimit = opts.defaultLimit ?? 20;
  const maxLimit = opts.maxLimit ?? 100;

  const base = z.object({
    limit: integer
      .refine((n) => n >= 1, "Must be at least 1")
      .refine((n) => n <= maxLimit, "Must be at most " + maxLimit)
      .default(defLimit),
    offset: integer.refine((n) => n >= 0, "Must be at least 0").default(0),
    sort: optionalNonEmptyString, // "field" or "-field"
  });

  if (!opts.allowedSort || opts.allowedSort.length === 0) return base;

  const allowed = new Set(opts.allowedSort);
  return base.superRefine((v, ctx) => {
    if (!v.sort) return;
    const field = v.sort.startsWith("-") ? v.sort.slice(1) : v.sort;
    if (!allowed.has(field)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sort"],
        message: "Invalid sort field",
      });
    }
  });
};
