import { type App } from "@repo/hono";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";

import {
  validateUpdateAuthPreferenceSchema,
  validateSignupSchema,
  validateFactorSigninSchema,
  validateEmailSigninSchema,
  validateAccountRecoverySchema,
  validateOtpInitiationSchema,
  validateOtpInputSchema,
  validateGetRecoveryCodesSchema,
} from "../schemas/auth";
import { disable2FASchema, validateOtpSchema } from "../schemas/totp";

import { resetPasswordSchema, forgotPasswordSchema } from "../schemas/password";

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
  disable2FAService,
} from "../services/auth";
import { validateOtpService } from "../services/totp";

export const registerAuthRoutes = (app: App) => {
  app.use(describeRoute({ tags: ["Auth"] }));

  app.post(
    "/signup",
    describeRoute({ summary: "Signup" }),
    zValidator("json", validateSignupSchema as any),
    async (c) => {
      const payload = c.req.valid("json") as any;
      const session = c.get("session");

      const { status, ...rest } = await signupService(payload, session, c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/signup/otp",
    describeRoute({ summary: "Initiate signup OTP" }),
    zValidator("json", validateOtpInitiationSchema as any),
    async (c) => {
      const payload = c.req.valid("json") as any;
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
    zValidator("json", validateOtpInputSchema as any),
    async (c) => {
      const payload = c.req.valid("json") as any;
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
    zValidator("json", validateEmailSigninSchema as any),
    async (c) => {
      const payload = c.req.valid("json") as any;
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
    zValidator("json", validateFactorSigninSchema as any),
    async (c) => {
      const payload = c.req.valid("json") as any;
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
    zValidator("json", validateFactorSigninSchema as any),
    async (c) => {
      const payload = c.req.valid("json") as any;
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
    zValidator("json", validateUpdateAuthPreferenceSchema as any),
    async (c) => {
      const payload = c.req.valid("json") as any;
      const { status, ...rest } = await updateAuthPreferenceService(payload);

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------RECOVERY ROUTES---------------- */
  app.post(
    "/recovery",
    describeRoute({ summary: "Account recovery" }),
    zValidator("json", validateAccountRecoverySchema as any),
    async (c) => {
      const payload = c.req.valid("json") as any;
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
    zValidator("json", validateGetRecoveryCodesSchema as any),
    async (c) => {
      const payload = c.req.valid("json") as any;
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

  /* ----------------Password Routes---------------- */
  app.post(
    "/forgot-password",
    describeRoute({ summary: "Forgot password" }),
    zValidator("json", forgotPasswordSchema as any),
    async (c) => {
      const payload = c.req.valid("json") as any;
      const session = c.get("session");

      const { status, ...rest } = await forgotPasswordService(
        payload.email,
        session,
        c,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  app.put(
    "/reset-password",
    describeRoute({ summary: "Reset password" }),
    zValidator("json", resetPasswordSchema as any),
    async (c) => {
      const payload = c.req.valid("json") as any;
      const session = c.get("session");

      const { status, ...rest } = await resetPasswordService(
        payload,
        session,
        c,
      );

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
