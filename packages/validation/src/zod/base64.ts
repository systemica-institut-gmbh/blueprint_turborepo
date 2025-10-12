import { z } from "zod";

/**
 * Regular expression for validating base64 strings.
 * Matches standard base64 encoding with optional padding.
 */
const BASE64_REGEX = /^[A-Za-z0-9+/]*={0,2}$/;

/**
 * Regular expression for validating base64url strings (URL-safe base64).
 * Uses - and _ instead of + and /, no padding.
 */
const BASE64_URL_REGEX = /^[A-Za-z0-9_-]*$/;

/**
 * Validates if a string is a valid base64 encoded string.
 *
 * @param str - String to validate
 * @returns true if valid base64, false otherwise
 */
const isValidBase64 = (str: string): boolean => {
  if (!BASE64_REGEX.test(str)) return false;

  // Check length is multiple of 4 (with padding)
  if (str.length % 4 !== 0) return false;

  // Try to decode to verify it's valid
  try {
    // In Node.js/Bun environment
    if (typeof Buffer !== "undefined") {
      Buffer.from(str, "base64");
      return true;
    }
    // In browser environment
    if (typeof atob !== "undefined") {
      atob(str);
      return true;
    }
    // Fallback - just regex validation
    return true;
  } catch {
    return false;
  }
};

/**
 * Validates if a string is a valid base64url encoded string.
 *
 * @param str - String to validate
 * @returns true if valid base64url, false otherwise
 */
const isValidBase64Url = (str: string): boolean => {
  if (!BASE64_URL_REGEX.test(str)) return false;

  try {
    // Convert base64url to base64 for validation
    let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    // Add padding if needed
    while (base64.length % 4) {
      base64 += "=";
    }

    // Validate as regular base64
    if (typeof Buffer !== "undefined") {
      Buffer.from(base64, "base64");
      return true;
    }
    if (typeof atob !== "undefined") {
      atob(base64);
      return true;
    }
    return true;
  } catch {
    return false;
  }
};

/**
 * Zod schema for base64 encoded strings.
 *
 * Validates standard base64 encoding with proper padding.
 *
 * @example
 * ```ts
 * base64.parse("SGVsbG8gV29ybGQ="); // "SGVsbG8gV29ybGQ="
 * base64.parse("invalid-base64!"); // throws - "Invalid base64 string"
 * base64.parse("SGVsbG8"); // throws - "Invalid base64 string" (missing padding)
 * ```
 */
export const base64 = z
  .string()
  .trim()
  .refine(isValidBase64, "Invalid base64 string");

/**
 * Zod schema for base64url encoded strings (URL-safe base64).
 *
 * Validates base64url encoding (uses - and _ instead of + and /, no padding).
 *
 * @example
 * ```ts
 * base64Url.parse("SGVsbG8gV29ybGQ"); // "SGVsbG8gV29ybGQ"
 * base64Url.parse("SGVsbG8-V29ybGQ"); // "SGVsbG8-V29ybGQ"
 * base64Url.parse("invalid+base64="); // throws - "Invalid base64url string"
 * ```
 */
export const base64Url = z
  .string()
  .trim()
  .refine(isValidBase64Url, "Invalid base64url string");

/**
 * Zod schema for optional base64 strings.
 *
 * Treats empty strings and null/undefined as undefined.
 *
 * @example
 * ```ts
 * optionalBase64.parse(""); // undefined
 * optionalBase64.parse(null); // undefined
 * optionalBase64.parse("SGVsbG8gV29ybGQ="); // "SGVsbG8gV29ybGQ="
 * optionalBase64.parse("invalid"); // throws - "Invalid base64 string"
 * ```
 */
export const optionalBase64 = z.preprocess((v) => {
  if (v == null) return undefined;
  const s = String(v).trim();
  return s === "" ? undefined : s;
}, base64.optional());

/**
 * Zod schema for base64 encoded images with data URI format.
 *
 * Validates data URI format: data:image/[type];base64,[data]
 *
 * @example
 * ```ts
 * base64Image.parse("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==");
 * base64Image.parse("data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD//gA+Q1JFQVRPUjogZ2QtanBlZyB2MS4wICh1c2luZyBJSkcgSlBFRyB2NjIpLCBkZWZhdWx0IHF1YWxpdHkK/9sAQwAIBgYHBgUIBwcHCQkICgwUDQwLCwwZEhMPFB0aHx4dGhwcICQuJyAiLCMcHCg3KSwwMTQ0NB8nOT04MjwuMzQy/9sAQwEJCQkMCwwYDQ0YMiEcITIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIy/8AAEQgAAQABAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBkQgUobHwFcHR4fEjJjMlJyc4OTpCUlNUVVZXWFlaeHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nnq4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD3+iiigD//2Q==");
 * base64Image.parse("invalid-data-uri"); // throws - "Invalid base64 image data URI"
 * ```
 */
export const base64Image = z
  .string()
  .trim()
  .regex(
    /^data:image\/(png|jpe?g|gif|webp|bmp|svg\+xml);base64,([A-Za-z0-9+/]*={0,2})$/,
    "Invalid base64 image data URI",
  )
  .refine((str) => {
    // Extract and validate the base64 part
    const base64Part = str.split(",")[1];
    return base64Part ? isValidBase64(base64Part) : false;
  }, "Invalid base64 encoding in data URI");

/**
 * Zod schema for base64 encoded files with data URI format.
 *
 * Validates data URI format for any file type: data:[mediatype];base64,[data]
 *
 * @example
 * ```ts
 * base64File.parse("data:text/plain;base64,SGVsbG8gV29ybGQ="); // Valid
 * base64File.parse("data:application/pdf;base64,JVBERi0xLjQK..."); // Valid
 * base64File.parse("not-a-data-uri"); // throws - "Invalid base64 file data URI"
 * ```
 */
export const base64File = z
  .string()
  .trim()
  .regex(
    /^data:([a-zA-Z0-9][a-zA-Z0-9!#$&\-\^_]*\/[a-zA-Z0-9][a-zA-Z0-9!#$&\-\^_]*)?;base64,([A-Za-z0-9+/]*={0,2})$/,
    "Invalid base64 file data URI",
  )
  .refine((str) => {
    // Extract and validate the base64 part
    const base64Part = str.split(",")[1];
    return base64Part ? isValidBase64(base64Part) : false;
  }, "Invalid base64 encoding in data URI");
