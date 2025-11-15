import { type App } from "@repo/hono";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";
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
  type ValidateSignupPayload,
  type ValidateFactorSigninPayload,
  type ValidateEmailSigninPayload,
  type ValidateAccountRecoveryPayload,
  type ValidateOtpInitiationPayload,
  type ValidateOtpInputPayload,
  type ValidateUpdateAuthPreferencePayload,
  type ValidateGetRecoveryCodesPayload,
  type ValidatePasskeySignupOptionPayload,
} from "../schemas/auth";

import {
  resetPasswordSchema,
  forgotPasswordSchema,
  type ValidateResetPasswordPayload,
  type ValidateForgotPasswordPayload,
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
import { generateRegistrationOptionService, generateSigninOptionService } from "../services/passkey";

function asZodSchema<T extends z.ZodTypeAny>(
  schema: T,
): Parameters<typeof zValidator>[1] {
  return schema as unknown as Parameters<typeof zValidator>[1];
}

export const registerAuthRoutes = (app: App) => {
  app.use(describeRoute({ tags: ["Auth"] }));

  app.post(
    "/signup",
    describeRoute({ summary: "Signup" }),
    zValidator("json", asZodSchema(validateSignupSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidateSignupPayload;
      const session = c.get("session");

      const { status, ...rest } = await signupService(payload, session, c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/signup/otp",
    describeRoute({ summary: "Initiate signup OTP" }),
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
    describeRoute({ summary: "Verify signup OTP" }),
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
    describeRoute({ summary: "Signin via email" }),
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
    describeRoute({ summary: "Signin first factor" }),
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
    describeRoute({ summary: "Signin second factor" }),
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
    describeRoute({ summary: "Update auth preference" }),
    authenticateUser({
      roles: [-1],
    }),
    zValidator("json", asZodSchema(validateUpdateAuthPreferenceSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidateUpdateAuthPreferencePayload;
      const { status, ...rest } = await updateAuthPreferenceService(payload);

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------RECOVERY ROUTES---------------- */
  app.post(
    "/recovery",
    describeRoute({ summary: "Account recovery" }),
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
    describeRoute({ summary: "Get account recovery codes" }),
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
    }),
    zValidator("json", asZodSchema(validatePasskeySignupOptionSchema)),
    async (c) => {
      const payload = c.req.valid("json") as ValidatePasskeySignupOptionPayload;
      const session = c.get("session");

      const { status, ...rest } = await generateRegistrationOptionService(
        payload,
        session
      );

      c.status(status);
      return c.json(rest);
    }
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
    }
  );

  /* ----------------Password Routes---------------- */
  app.post(
    "/forgot-password",
    describeRoute({ summary: "Forgot password" }),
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
    describeRoute({ summary: "Reset password" }),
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
    describeRoute({ summary: "Get available auth methods" }),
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
    describeRoute({ summary: "Refresh access token" }),
    async (c) => {
      const session = c.get("session");

      const { status, ...rest } = await refreshAccessTokenService(session, c);

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------LOGOUT---------------- */
  app.post("/logout", describeRoute({ summary: "Logout" }), async (c) => {
    const session = c.get("session");

    const { status, ...rest } = await logoutService(session, c);

    c.status(status);
    return c.json(rest);
  });
};
