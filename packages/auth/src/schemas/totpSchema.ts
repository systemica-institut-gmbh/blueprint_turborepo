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

export const validateGetTotpSchema = z.object({
  userId: z.string().min(1),
  email: z.email(),
});

export type ValidateGetTotpPayload = z.infer<typeof validateGetTotpSchema>;

/**
 * Schema for validating the request body of the updateOtp API.
 */
export const updateOtpSchema = z.object({
  id: z.string().min(1),
  otp: z.string().min(1),
});

export type ValidateUpdateOtpPayload = z.infer<typeof updateOtpSchema>;
