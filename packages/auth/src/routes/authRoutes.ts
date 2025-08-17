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
} from "../schemas/authSchema";

import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../schemas/passwordSchema";
import {
  disable2FASchema,
  updateOtpSchema,
  validateOtpSchema,
} from "../schemas/totpSchema";

import { authRole } from "../middlewares/auth";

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
  forgotPasswordService as forgotPasswordSvc,
  resetPasswordService as resetPasswordSvc,
  disable2FAService,
} from "../services/authService";

import app from "@repo/shared/hono/app";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";

/* ----------------EMAIL SIGNUP---------------- */
app.post(
  "/signup",
  describeRoute({ tags: ["Auth"], summary: "Signup" }),
  zValidator("json", validateSignupSchema),
  async (c) => {
    const payload = c.req.valid("json");
    const session = c.get("session");

    const { status, ...rest } = await signupService(payload, session, c);
    return c.json(rest, status);
  }
);

app.post(
  "/signup/otp",
  describeRoute({ tags: ["Auth"], summary: "Initiate signup OTP" }),
  zValidator("json", validateOtpInitiationSchema),
  async (c) => {
    const payload = c.req.valid("json");
    const session = c.get("session");

    const { status, ...rest } = await initiateOtpService(
      payload.email,
      session
    );
    c.status(status as any);
    return c.json(rest);
  }
);

app.post(
  "/signup/verify-otp",
  describeRoute({ tags: ["Auth"], summary: "Verify signup OTP" }),
  zValidator("json", validateOtpInputSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = await verifyOtpService(body.otp, c.req as any);
    c.status(status as any);
    return c.json(rest);
  }
);

/* ----------------GOOGLE OAUTH SIGNUP---------------- */
app.post(
  "/google",
  describeRoute({ tags: ["Auth"], summary: "Google OAuth flow" }),
  zValidator("json", validateGoogleFlowSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = await googleFlowService(
      body.googleCode,
      c.req as any,
      c.res as any
    );
    c.status(status as any);
    return c.json(rest);
  }
);

// to redirect user to google OAuth page.
app.get(
  "/google/redirect",
  describeRoute({ tags: ["Auth"], summary: "Google OAuth redirect" }),
  zValidator("query", validateGoogleSchema),
  async (c) => {
    const query = c.req.valid("query");
    const { status, ...rest } = await googleAuthRedirectService(query.options);
    c.status(status as any);
    return c.json(rest);
  }
);

/* ----------------EMAIL SIGNIN---------------- */
app.post(
  "/signin/email",
  describeRoute({ tags: ["Auth"], summary: "Signin via email" }),
  zValidator("json", validateEmailSigninSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = await emailSigninService(body.email, {} as any);
    c.status(status as any);
    return c.json(rest);
  }
);

app.post(
  "/signin/first-factor",
  describeRoute({ tags: ["Auth"], summary: "Signin first factor" }),
  zValidator("json", validateFactorSigninSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = await firstFactorSigninService(
      body.authFactorData as any,
      c.get("session") as any
    );
    c.status(status as any);
    return c.json(rest);
  }
);

app.post(
  "/signin/second-factor",
  describeRoute({ tags: ["Auth"], summary: "Signin second factor" }),
  zValidator("json", validateFactorSigninSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = await secondFactorSigninService(
      body.authFactorData as any,
      c.get("session") as any
    );
    c.status(status as any);
    return c.json(rest);
  }
);

/* ----------------USER AUTH DETAILS---------------- */
app.post(
  "/preference",
  describeRoute({ tags: ["Auth"], summary: "Update auth preference" }),
  authRole([-1]),
  zValidator("json", validateUpdateAuthPreferenceSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = (await updateAuthPreferenceService(
      body.userId,
      body.authOrder as any
    )) as any;
    c.status(status as any);
    return c.json(rest);
  }
);

/* ----------------RECOVERY ROUTES---------------- */
app.post(
  "/recovery",
  describeRoute({ tags: ["Auth"], summary: "Account recovery" }),
  zValidator("json", validateAccountRecoverySchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = await accountRecoveryService(
      body.recoveryCodes,
      body.length,
      c.req as any,
      c.res as any
    );
    c.status(status as any);
    return c.json(rest);
  }
);

app.post(
  "/recovery/codes",
  describeRoute({ tags: ["Auth"], summary: "Get account recovery codes" }),
  zValidator("json", validateGetRecoveryCodesSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = await getAccountRecoveryCodesService(
      body.length,
      c.req as any
    );
    c.status(status as any);
    return c.json(rest);
  }
);

/* ----------------PASSKEY ROUTES---------------- */
app.post(
  "/passkey/signup-options",
  describeRoute({ tags: ["Auth"], summary: "Generate passkey signup options" }),
  zValidator("json", validatePasskeySignupOptionSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = { status: 200, message: "OK" } as any;
    return c.json(rest, status);
  }
);

app.get(
  "/passkey/signin-options",
  describeRoute({ tags: ["Auth"], summary: "Generate passkey signin options" }),
  async (c) => {
    const { status, ...rest } = { status: 200, message: "OK" } as any;
    return c.json(rest, status);
  }
);

/* ----------------Password Routes---------------- */
app.post(
  "/forgot-password",
  describeRoute({ tags: ["Auth"], summary: "Forgot password" }),
  zValidator("json", forgotPasswordSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = (await forgotPasswordSvc(
      body.email,
      c.req as any
    )) as any;
    c.status(status as any);
    return c.json(rest);
  }
);

app.put(
  "/reset-password",
  describeRoute({ tags: ["Auth"], summary: "Reset password" }),
  zValidator("json", resetPasswordSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = (await resetPasswordSvc(
      body.id,
      body.newPassword
    )) as any;
    c.status(status as any);
    return c.json(rest);
  }
);

/* ----------------TOTP Routes---------------- */
app.get(
  "/totp/status",
  describeRoute({ tags: ["Auth"], summary: "Get TOTP status" }),
  authRole([-1]),
  async (c) => {
    const { status, ...rest } = { status: 200, message: "OK" } as any;
    return c.json(rest, status);
  }
);

app.post(
  "/disable-2fa",
  describeRoute({ tags: ["Auth"], summary: "Disable 2FA" }),
  zValidator("json", disable2FASchema),
  authRole([-1]),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = (await disable2FAService(
      body.id,
      body.otp
    )) as any;
    c.status(status as any);
    return c.json(rest);
  }
);

app.get(
  "/totp/setup",
  describeRoute({ tags: ["Auth"], summary: "Get TOTP setup" }),
  authRole([-1]),
  async (c) => {
    const { status, ...rest } = { status: 200, message: "OK" } as any;
    return c.json(rest, status);
  }
);

app.post(
  "/totp/validate",
  describeRoute({ tags: ["Auth"], summary: "Validate TOTP" }),
  zValidator("json", validateOtpSchema),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = { status: 200, message: "OK" } as any;
    return c.json(rest, status);
  }
);

app.post(
  "/update-otp",
  describeRoute({ tags: ["Auth"], summary: "Update TOTP" }),
  zValidator("json", updateOtpSchema),
  authRole([-1]),
  async (c) => {
    const body = c.req.valid("json");
    const { status, ...rest } = { status: 200, message: "OK" } as any;
    return c.json(rest, status);
  }
);

/* ----------------SESSION RELATED---------------- */
app.get(
  "/methods",
  describeRoute({ tags: ["Auth"], summary: "Get available auth methods" }),
  async (c) => {
    const { status, ...rest } = await changeCurrentAuthMethodService(
      c.req as any
    );
    c.status(status as any);
    return c.json(rest);
  }
);

/* ----------------ACCESS TOKEN REFRESH---------------- */
app.post(
  "/refresh",
  describeRoute({ tags: ["Auth"], summary: "Refresh access token" }),
  async (c) => {
    const { status, ...rest } = await refreshAccessTokenService(
      c.req as any,
      c.res as any
    );
    c.status(status as any);
    return c.json(rest);
  }
);

/* ----------------LOGOUT---------------- */
app.post(
  "/logout",
  describeRoute({ tags: ["Auth"], summary: "Logout" }),
  async (c) => {
    const { status, ...rest } = await logoutService(c.req as any, c.res as any);
    c.status(status as any);
    return c.json(rest);
  }
);

export default app;
