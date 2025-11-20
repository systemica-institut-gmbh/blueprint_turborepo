import { type App } from "@repo/hono";
import { validator as zValidator, describeRoute, resolver } from "@repo/hono";
import { z } from "zod";

import {
  validateUpdateAuthPreferenceSchema,
  validateSignupSchema,
  validateFactorSigninSchema,
  validateEmailSigninSchema,
  validateAccountRecoverySchema,
  validateOtpInitiationSchema,
  validateOtpInputSchema,
  validateGetRecoveryCodesSchema,
  validatePasskeySignupOptionSchema,
  type ValidateFactorSigninPayload,
  type ValidateEmailSigninPayload,
  type ValidateAccountRecoveryPayload,
  type ValidateOtpInitiationPayload,
  type ValidateOtpInputPayload,
  type ValidateUpdateAuthPreferencePayload,
  type ValidateGetRecoveryCodesPayload,
  type ValidatePasskeySignupOptionPayload,
  signupResponseSchema,
  signinResponseSchema,
  otpResponseSchema,
  authMethodsResponseSchema,
  recoveryCodesResponseSchema,
  passkeyOptionsResponseSchema,
  successResponseSchema,
  errorResponseSchema,
} from "../schemas/auth";

import {
  resetPasswordSchema,
  forgotPasswordSchema,
  type ValidateResetPasswordPayload,
  type ValidateForgotPasswordPayload,
  passwordSuccessResponseSchema,
  passwordErrorResponseSchema,
} from "../schemas/password";

import { authenticateUser } from "../middlewares/auth";

import {
  emailSigninService,
  firstFactorSigninService,
  secondFactorSigninService,
  signupService,
  updateAuthPreferenceService,
  accountRecoveryService,
  getAccountRecoveryCodesService,
  initiateOtpService,
  verifyOtpService,
  refreshAccessTokenService,
  changeCurrentAuthMethodService,
  logoutService,
  forgotPasswordService,
  resetPasswordService,
} from "../services/auth";
import {
  generateRegistrationOptionService,
  generateSigninOptionService,
} from "../services/passkey";

function asZodSchema<T extends z.ZodTypeAny>(
  schema: T,
): Parameters<typeof zValidator>[1] {
  return schema as unknown as Parameters<typeof zValidator>[1];
}

export const registerAuthRoutes = (app: App) => {
  app.use(describeRoute({ tags: ["Auth"] }));

  app.post(
    "/signup",
    describeRoute({
      summary: "Signup",
      tags: ["Auth"],
      responses: {
        200: {
          description: "User signed up successfully",
          content: {
            "application/json": {
              schema: resolver(signupResponseSchema),
            },
          },
        },
        400: {
          description: "Invalid request body or user already exists",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
        500: {
          description: "Internal server error",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    zValidator("json", validateSignupSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const session = c.get("session");

      const { status, ...rest } = await signupService(payload, session, c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/signup/otp",
    describeRoute({
      tags: ["Auth"],
      summary: "Initiate signup OTP",
      responses: {
        200: {
          description: "OTP sent successfully",
          content: {
            "application/json": {
              schema: resolver(otpResponseSchema),
            },
          },
        },
        400: {
          description: "Invalid email or OTP already sent",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    zValidator("json", asZodSchema(validateOtpInitiationSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidateOtpInitiationPayload;
      const session = c.get("session");

      const { status, ...rest } = await initiateOtpService(
        payload.email,
        session,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/signup/verify-otp",
    describeRoute({
      summary: "Verify signup OTP",
      tags: ["Auth"],
      responses: {
        200: {
          description: "OTP verified successfully",
          content: {
            "application/json": {
              schema: resolver(otpResponseSchema),
            },
          },
        },
        400: {
          description: "Invalid or expired OTP",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    zValidator("json", asZodSchema(validateOtpInputSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidateOtpInputPayload;
      const session = c.get("session");

      const { status, ...rest } = await verifyOtpService(payload.otp, session);

      c.status(status);
      return c.json(rest);
    },
  );

  // Third-party OAuth removed

  /* ----------------EMAIL SIGNIN---------------- */
  app.post(
    "/signin/email",
    describeRoute({
      tags: ["Auth"],
      summary: "Signin via email",
      responses: {
        200: {
          description: "Email signin initiated",
          content: {
            "application/json": {
              schema: resolver(signinResponseSchema),
            },
          },
        },
        400: {
          description: "Invalid email",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
        404: {
          description: "User not found",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    zValidator("json", asZodSchema(validateEmailSigninSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidateEmailSigninPayload;
      const session = c.get("session");

      const { status, ...rest } = await emailSigninService(
        payload.email,
        session,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/signin/first-factor",
    describeRoute({
      tags: ["Auth"],
      summary: "Signin first factor",
      responses: {
        200: {
          description: "First factor authentication successful",
          content: {
            "application/json": {
              schema: resolver(signinResponseSchema),
            },
          },
        },
        400: {
          description: "Invalid credentials",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
        401: {
          description: "Authentication failed",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    zValidator("json", asZodSchema(validateFactorSigninSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidateFactorSigninPayload;
      const session = c.get("session");

      const { status, ...rest } = await firstFactorSigninService(
        payload,
        session,
        c,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/signin/second-factor",
    describeRoute({ tags: ["Auth"], summary: "Signin second factor" }),
    zValidator("json", asZodSchema(validateFactorSigninSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidateFactorSigninPayload;
      const session = c.get("session");

      const { status, ...rest } = await secondFactorSigninService(
        payload,
        session,
        c,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------USER AUTH DETAILS---------------- */
  app.post(
    "/preference",
    describeRoute({ summary: "Update auth preference", tags: ["Auth"] }),
    authenticateUser({
      roles: [-1],
    }),
    zValidator("json", asZodSchema(validateUpdateAuthPreferenceSchema)),
    async (c) => {
      const payload = c.req.valid(
        "json",
      ) as ValidateUpdateAuthPreferencePayload;
      const { status, ...rest } = await updateAuthPreferenceService(payload);

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------RECOVERY ROUTES---------------- */
  app.post(
    "/recovery",
    describeRoute({ summary: "Account recovery", tags: ["Auth"] }),
    zValidator("json", asZodSchema(validateAccountRecoverySchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidateAccountRecoveryPayload;
      const session = c.get("session");

      const { status, ...rest } = await accountRecoveryService(
        payload,
        session,
        c,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/recovery/codes",
    describeRoute({
      summary: "Get account recovery codes",
      tags: ["Auth"],
      responses: {
        200: {
          description: "Recovery codes generated successfully",
          content: {
            "application/json": {
              schema: resolver(recoveryCodesResponseSchema),
            },
          },
        },
        400: {
          description: "Invalid request",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    zValidator("json", asZodSchema(validateGetRecoveryCodesSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidateGetRecoveryCodesPayload;
      const session = c.get("session");

      const { status, ...rest } = await getAccountRecoveryCodesService(
        payload.length,
        session,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  // Passkeys removed
  /* ----------------PASSKEY ROUTES---------------- */
  app.post(
    "/passkey/signup-options",
    describeRoute({
      tags: ["Auth"],
      summary: "Generate passkey signup options",
      responses: {
        200: {
          description: "Passkey registration options generated",
          content: {
            "application/json": {
              schema: resolver(passkeyOptionsResponseSchema),
            },
          },
        },
        400: {
          description: "Invalid request",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    zValidator("json", asZodSchema(validatePasskeySignupOptionSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidatePasskeySignupOptionPayload;
      const session = c.get("session");

      const { status, ...rest } = await generateRegistrationOptionService(
        payload,
        session,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.get(
    "/passkey/signin-options",
    describeRoute({
      tags: ["Auth"],
      summary: "Generate passkey signin options",
    }),
    async (c) => {
      const session = c.get("session");

      const { status, ...rest } = await generateSigninOptionService(session);

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------Password Routes---------------- */
  app.post(
    "/forgot-password",
    describeRoute({
      tags: ["Auth"],
      summary: "Forgot password",
      responses: {
        200: {
          description: "Password reset email sent",
          content: {
            "application/json": {
              schema: resolver(passwordSuccessResponseSchema),
            },
          },
        },
        400: {
          description: "Invalid email",
          content: {
            "application/json": {
              schema: resolver(passwordErrorResponseSchema),
            },
          },
        },
        404: {
          description: "User not found",
          content: {
            "application/json": {
              schema: resolver(passwordErrorResponseSchema),
            },
          },
        },
      },
    }),
    zValidator("json", asZodSchema(forgotPasswordSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidateForgotPasswordPayload;
      const session = c.get("session");

      const { status, ...rest } = await forgotPasswordService(
        payload.email,
        session,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.put(
    "/reset-password",
    describeRoute({
      summary: "Reset password",
      tags: ["Auth"],
      responses: {
        200: {
          description: "Password reset successful",
          content: {
            "application/json": {
              schema: resolver(passwordSuccessResponseSchema),
            },
          },
        },
        400: {
          description: "Invalid reset token or password",
          content: {
            "application/json": {
              schema: resolver(passwordErrorResponseSchema),
            },
          },
        },
      },
    }),
    zValidator("json", asZodSchema(resetPasswordSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidateResetPasswordPayload;

      const { status, ...rest } = await resetPasswordService(payload);

      c.status(status);
      return c.json(rest);
    },
  );

  // TOTP routes removed

  /* ----------------SESSION RELATED---------------- */
  app.get(
    "/methods",
    describeRoute({
      tags: ["Auth"],
      summary: "Get available auth methods",
      responses: {
        200: {
          description: "Available authentication methods retrieved",
          content: {
            "application/json": {
              schema: resolver(authMethodsResponseSchema),
            },
          },
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    async (c) => {
      const session = c.get("session");

      const { status, ...rest } = await changeCurrentAuthMethodService(session);

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------ACCESS TOKEN REFRESH---------------- */
  app.post(
    "/refresh",
    describeRoute({
      summary: "Refresh access token",
      tags: ["Auth"],
      responses: {
        200: {
          description: "Access token refreshed successfully",
          content: {
            "application/json": {
              schema: resolver(successResponseSchema),
            },
          },
        },
        401: {
          description: "Invalid or expired refresh token",
          content: {
            "application/json": {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    async (c) => {
      const session = c.get("session");

      const { status, ...rest } = await refreshAccessTokenService(session, c);

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------LOGOUT---------------- */
  app.post(
    "/logout",
    describeRoute({
      summary: "Logout",
      tags: ["Auth"],
      responses: {
        200: {
          description: "Logged out successfully",
          content: {
            "application/json": {
              schema: resolver(successResponseSchema),
            },
          },
        },
      },
    }),
    async (c) => {
      const session = c.get("session");

      const { status, ...rest } = await logoutService(session, c);

      c.status(status);
      return c.json(rest);
    },
  );
};
