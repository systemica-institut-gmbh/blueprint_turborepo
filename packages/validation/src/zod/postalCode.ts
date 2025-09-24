import { z } from 'zod';

/**
 * Postal code validation patterns for DACH countries (Germany, Austria, Switzerland).
 */
const POSTAL_VALIDATORS = {
  DE: /^\d{5}$/,
  CH: /^\d{4}$/,
  AT: /^\d{4}$/,
} as const;

/**
 * Mapping of German country names (lowercase) to DACH country codes.
 * Supports various spellings of Austria (with/without umlauts).
 */
const COUNTRY_NAME_TO_KEY: Record<string, keyof typeof POSTAL_VALIDATORS> = {
  deutschland: 'DE',
  schweiz: 'CH',
  österreich: 'AT',
  oesterreich: 'AT',
  osterreich: 'AT',
};

/**
 * Maps a human-readable country name to a DACH country key.
 * 
 * @param name - Country name in German
 * @returns DACH country key or undefined if not supported
 */
const toDachKey = (name?: string) => {
  if (!name) return undefined;
  return COUNTRY_NAME_TO_KEY[name.trim().toLowerCase()];
};

/**
 * Creates a Zod schema for postal codes with DACH country validation.
 * 
 * Validates postal codes based on country-specific formats:
 * - Germany (DE): 5 digits (e.g., "12345")
 * - Switzerland (CH): 4 digits (e.g., "8001")
 * - Austria (AT): 4 digits (e.g., "1010")
 * 
 * For non-DACH countries, no validation is applied (accepts any format).
 * 
 * @param country - Country name in German (optional)
 * @param message - Custom error message for invalid postal codes
 * @returns Zod schema that validates postal codes for the specified country
 * 
 * @example
 * ```ts
 * const dePostal = postalCodeDach("Deutschland");
 * dePostal.parse("12345"); // "12345"
 * dePostal.parse("1234"); // throws - "Invalid postal code for the specified country."
 * 
 * const chPostal = postalCodeDach("Schweiz");
 * chPostal.parse("8001"); // "8001"
 * chPostal.parse("80011"); // throws - "Invalid postal code for the specified country."
 * 
 * const usPostal = postalCodeDach("USA");
 * usPostal.parse("12345-6789"); // "12345-6789" (no validation for non-DACH)
 * ```
 */
export const postalCodeDach = (
  country?: string,
  message = 'Invalid postal code for the specified country.'
) =>
  z.string().trim().superRefine((pc, ctx) => {
    const key = toDachKey(country);
    if (!key) return; // not a DACH country we validate → accept any format
    const re = POSTAL_VALIDATORS[key];
    if (!re.test(pc)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message,
      });
    }
  });
