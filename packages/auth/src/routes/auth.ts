import { type App } from "@repo/hono";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";

import {
  validateUpdateAuthPreferenceSchema,
  validateSignupSchema,
  validateFactorSigninSchema,
  validateEmailSigninSchema,
  validateAccountRecoverySchema,
  validateGoogleFlowSchema,
  validateGoogleSchema,
  validateOtpInitiationSchema,
  validateOtpInputSchema,
  validatePasskeySignupOptionSchema,
  validateGetRecoveryCodesSchema,
} from "../schemas/auth";
import {
  disable2FASchema,
  updateOtpSchema,
  validateGetTotpSchema,
  validateOtpSchema,
} from "../schemas/totp";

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
  googleFlowService,
  googleAuthRedirectService,
  initiateOtpService,
  verifyOtpService,
  refreshAccessTokenService,
  changeCurrentAuthMethodService,
  logoutService,
  forgotPasswordService,
  resetPasswordService,
  disable2FAService,
} from "../services/auth";
import {
  generateRegistrationOptionService,
  generateSigninOptionService,
} from "../services/passkey";
import {
  getTotpService,
  getTotpStatusService,
  updateOtpService,
  validateOtpService,
} from "../services/totp";

export const registerAuthRoutes = (app: App) => {
  app.use(describeRoute({ tags: ["Auth"] }));

  app.post(
    "/signup",
    describeRoute({ summary: "Signup" }),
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
    describeRoute({ summary: "Initiate signup OTP" }),
    zValidator("json", validateOtpInitiationSchema),
    async (c) => {
      const payload = c.req.valid("json");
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
    zValidator("json", validateOtpInputSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const session = c.get("session");

      const { status, ...rest } = await verifyOtpService(payload.otp, session);

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------GOOGLE OAUTH SIGNUP---------------- */
  app.post(
    "/google",
    describeRoute({ summary: "Google OAuth flow" }),
    zValidator("json", validateGoogleFlowSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const session = c.get("session");

      const { status, ...rest } = await googleFlowService(
        payload.googleCode,
        session,
        c,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  // to redirect user to google OAuth page.
  app.get(
    "/google/redirect",
    describeRoute({ summary: "Google OAuth redirect" }),
    zValidator("query", validateGoogleSchema),
    async (c) => {
      const payload = c.req.valid("query");
      const { status, ...rest } = await googleAuthRedirectService(
        payload.options,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------EMAIL SIGNIN---------------- */
  app.post(
    "/signin/email",
    describeRoute({ summary: "Signin via email" }),
    zValidator("json", validateEmailSigninSchema),
    async (c) => {
      const payload = c.req.valid("json");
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
    zValidator("json", validateFactorSigninSchema),
    async (c) => {
      const payload = c.req.valid("json");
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
    zValidator("json", validateFactorSigninSchema),
    async (c) => {
      const payload = c.req.valid("json");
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
    zValidator("json", validateUpdateAuthPreferenceSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const { status, ...rest } = await updateAuthPreferenceService(payload);

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------RECOVERY ROUTES---------------- */
  app.post(
    "/recovery",
    describeRoute({ summary: "Account recovery" }),
    zValidator("json", validateAccountRecoverySchema),
    async (c) => {
      const payload = c.req.valid("json");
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
    zValidator("json", validateGetRecoveryCodesSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const session = c.get("session");

      const { status, ...rest } = await getAccountRecoveryCodesService(
        payload.length,
        session,
      );

      c.status(status);
      return c.json(rest);
    },
  );

  /* ----------------PASSKEY ROUTES---------------- */
  app.post(
    "/passkey/signup-options",
    describeRoute({
      tags: ["Auth"],
      summary: "Generate passkey signup options",
    }),
    zValidator("json", validatePasskeySignupOptionSchema),
    async (c) => {
      const payload = c.req.valid("json");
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
    describeRoute({ summary: "Forgot password" }),
    zValidator("json", forgotPasswordSchema),
    async (c) => {
      const payload = c.req.valid("json");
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
    zValidator("json", resetPasswordSchema),
    async (c) => {
      const payload = c.req.valid("json");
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

  /* ----------------TOTP Routes---------------- */
  app.get(
    "/totp/status",
    describeRoute({ summary: "Get TOTP status" }),
    authenticateUser({
      roles: [-1],
    }),
    async (c) => {
      const { status, ...rest } = await getTotpStatusService(c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/disable-2fa",
    describeRoute({ summary: "Disable 2FA" }),
    authenticateUser({
      roles: [-1],
    }),
    zValidator("json", disable2FASchema),
    async (c) => {
      const payload = c.req.valid("json");
      const { status, ...rest } = await disable2FAService(payload, c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.get(
    "/totp/setup",
    describeRoute({ summary: "Get TOTP setup" }),
    authenticateUser({
      roles: [-1],
    }),
    zValidator("json", validateGetTotpSchema),
    async (c) => {
      const payload = c.req.valid("json");

      const { status, ...rest } = await getTotpService(payload, c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/totp/validate",
    describeRoute({ summary: "Validate TOTP" }),
    zValidator("json", validateOtpSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const { status, ...rest } = await validateOtpService(payload, c);

      c.status(status);
      return c.json(rest);
    },
  );

  app.post(
    "/update-otp",
    describeRoute({ summary: "Update TOTP" }),
    authenticateUser({
      roles: [-1],
    }),
    zValidator("json", updateOtpSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const session = c.get("session");

      const { status, ...rest } = await updateOtpService(payload, session, c);

      c.status(status);
      return c.json(rest);
    },
  );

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
