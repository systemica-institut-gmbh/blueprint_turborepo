import { z } from "zod";

/**
 * Schema for validating the request body of the disable2FA API.
 */
export const disable2FASchema = z.object({
  id: z.string().min(1),
  otp: z.string().min(1),
});

export type ValidateDisable2FAPayload = z.infer<typeof disable2FASchema>;

/**
 * Schema for validating the request body of the validateOtp API.
 */
export const validateOtpSchema = z.object({
  id: z.string().min(1),
  otp: z.string().min(1),
  isRecovery: z.boolean().optional(),
});

export type ValidateOtpPayload = z.infer<typeof validateOtpSchema>;

// TOTP setup/update removed
