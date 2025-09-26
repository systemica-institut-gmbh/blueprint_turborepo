import { z } from 'zod';

/**
 * Zod schema for MongoDB ObjectId validation.
 * 
 * Validates 24-character hexadecimal strings (case-insensitive).
 * 
 * @example
 * ```ts
 * objectId.parse("507f1f77bcf86cd799439011"); // "507f1f77bcf86cd799439011"
 * objectId.parse("invalid"); // throws - "Invalid ObjectId"
 * ```
 */
export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId');

/**
 * Zod schema for UUID validation (versions 1-5).
 * 
 * Validates standard UUID format: 8-4-4-4-12 hexadecimal digits.
 * 
 * @example
 * ```ts
 * uuid.parse("123e4567-e89b-12d3-a456-426614174000"); // "123e4567-e89b-12d3-a456-426614174000"
 * uuid.parse("not-a-uuid"); // throws - "Invalid uuid"
 * ```
 */
export const uuid = z.uuid(); // v1–v5 valid
