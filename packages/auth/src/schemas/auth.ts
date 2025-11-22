import { z } from "zod";

const AuthenticationExtensionsClientOutputs = z.object({
  appid: z.boolean().optional(),
  credProps: z
    .object({
      rk: z.boolean().optional(),
    })
    .optional(),
  hmacCreateSecret: z.boolean().optional(),
});

const AuthenticationResponseSchema = z.object({
  id: z.string(),
  rawId: z.string(),
  response: z.object({
    clientDataJSON: z.string(),
    authenticatorData: z.string(),
    signature: z.string(),
    userHandle: z.string().optional(),
  }),
  authenticatorAttachment: z.enum(["cross-platform", "platform"]).optional(),
  clientExtensionResults: AuthenticationExtensionsClientOutputs,
  type: z.enum(["public-key"]),
});

const Base64URLString = z.string();

// AuthenticatorAttestationResponseJSON schema
const AuthenticatorAttestationResponseJSON = z.object({
  clientDataJSON: Base64URLString,
  attestationObject: Base64URLString,
  authenticatorData: Base64URLString.optional(),
  transports: z
    .array(
      z.enum([
        "ble",
        "cable",
        "hybrid",
        "internal",
        "nfc",
        "smart-card",
        "usb",
      ]),
    )
    .optional(),
  publicKeyAlgorithm: z.number().optional(),
  publicKey: Base64URLString.optional(),
});

// AuthenticatorAttachment is a union of 'platform' or 'cross-platform'
const AuthenticatorAttachment = z.enum(["platform", "cross-platform"]);

// PublicKeyCredentialType is typically just 'public-key'
const PublicKeyCredentialType = z.literal("public-key");

// Full schema for RegistrationResponseJSON
export const RegistrationResponseJSONSchema = z.object({
  id: Base64URLString,
  rawId: Base64URLString,
  response: AuthenticatorAttestationResponseJSON,
  authenticatorAttachment: AuthenticatorAttachment.optional(),
  clientExtensionResults: AuthenticationExtensionsClientOutputs,
  type: PublicKeyCredentialType,
});

export const validateSignupSchema = z
  .object({
    email: z.string().email(),
    firstName: z.string(),
    lastName: z.string(),
    dob: z.string().datetime().or(z.string().date()),
    title: z.string().optional(),
    password: z
      .string()
      .regex(/^(?=.*[A-Z])(?=.*[0-9])(?=.*[@$!%*?&]).{8,}$/, {
        message:
          "Password must be at least 8 characters long and include at least one uppercase letter, one number, and one special character (@$!%*?&)",
      })
      .optional(),
    passkeyResponse: RegistrationResponseJSONSchema.optional(),
  })
  .refine((data) => data.password || data.passkeyResponse, {
    message: "Either password or passkey is required",
  });

export type ValidateSignupPayload = z.infer<typeof validateSignupSchema>;

export const validateOtpInitiationSchema = z.object({
  email: z.string().email(),
});

export type ValidateOtpInitiationPayload = z.infer<
  typeof validateOtpInitiationSchema
>;

export const validateOtpInputSchema = z.object({
  otp: z.string().nonempty(),
});

export type ValidateOtpInputPayload = z.infer<typeof validateOtpInputSchema>;

// Third-party auth removed

export const validateEmailSigninSchema = z.object({
  email: z.string().email(),
});

export type ValidateEmailSigninPayload = z.infer<
  typeof validateEmailSigninSchema
>;

export const validateFactorSigninSchema = z.object({
  authFactorData: z
    .object({
      password: z.string().optional(),
      totp: z.string().optional(),
      passkeyResponse: AuthenticationResponseSchema.optional(),
    })
    .refine((data) => data.password || data.totp || data.passkeyResponse, {
      message: "Either password, totp or passkey is required",
      path: ["authFactorData"],
    }),
});

export type ValidateFactorSigninPayload = z.infer<
  typeof validateFactorSigninSchema
>;

export const validateLoginSchema = z.object({
  loginData: z
    .object({
      email: z.string().optional(),
      password: z.string().min(8).optional(),
      totp: z.string().optional(),
      passkeyResponse: AuthenticationResponseSchema.optional(),
    })
    .optional(),
});

// Passkey signup options removed

export const validateEmailSchema = z.object({
  userId: z.string(),
  token: z.string(),
});

export const validateUpdateAuthPreferenceSchema = z.object({
  userId: z.string(),
  authOrder: z.array(z.enum(["password", "totp", "passkeys"])),
});

export type ValidateUpdateAuthPreferencePayload = z.infer<
  typeof validateUpdateAuthPreferenceSchema
>;

export const validateAccountRecoverySchema = z.object({
  recoveryCodes: z.string(),
  length: z.number(),
});

export type ValidateAccountRecoveryPayload = z.infer<
  typeof validateAccountRecoverySchema
>;

export const validateGetRecoveryCodesSchema = z.object({
  length: z.number(),
});

export type ValidateGetRecoveryCodesPayload = z.infer<
  typeof validateGetRecoveryCodesSchema
>;

export const validatePasskeySignupOptionSchema = z.object({
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
});

export type ValidatePasskeySignupOptionPayload = z.infer<
  typeof validatePasskeySignupOptionSchema
>;

// Response schemas for OpenAPI documentation
export const successResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.any().optional(),
});

export const errorResponseSchema = z.object({
  success: z.boolean(),
  error: z.string(),
  details: z.any().optional(),
});

export const signupResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z
    .object({
      userId: z.string(),
      email: z.string(),
      sessionId: z.string().optional(),
    })
    .optional(),
});

export const signinResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z
    .object({
      requiresSecondFactor: z.boolean().optional(),
      availableFactors: z.array(z.string()).optional(),
      accessToken: z.string().optional(),
      refreshToken: z.string().optional(),
      user: z
        .object({
          id: z.string(),
          email: z.string(),
          firstName: z.string(),
          lastName: z.string(),
        })
        .optional(),
    })
    .optional(),
});

export const otpResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z
    .object({
      expiresAt: z.string().optional(),
      verified: z.boolean().optional(),
    })
    .optional(),
});

export const authMethodsResponseSchema = z.object({
  success: z.boolean(),
  data: z
    .object({
      availableMethods: z.array(z.string()),
      currentMethod: z.string().optional(),
      authOrder: z.array(z.string()).optional(),
    })
    .optional(),
});

export const recoveryCodesResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z
    .object({
      recoveryCodes: z.array(z.string()),
    })
    .optional(),
});

export const passkeyOptionsResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(), // PublicKeyCredentialCreationOptions is complex
});
