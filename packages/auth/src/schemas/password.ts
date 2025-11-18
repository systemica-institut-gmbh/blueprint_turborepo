import { z } from "zod";

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export type ValidateForgotPasswordPayload = z.infer<
  typeof forgotPasswordSchema
>;

export const resetPasswordSchema = z.object({
  id: z.string().min(1),
  newPassword: z
    .string()
    .regex(/^(?=.*[A-Z])(?=.*[0-9])(?=.*[@$!%*?&]).{8,}$/, {
      message:
        "Password must be at least 8 characters long and include at least one uppercase letter, one number, and one special character (@$!%*?&)",
    }),
});

export type ValidateResetPasswordPayload = z.infer<typeof resetPasswordSchema>;
