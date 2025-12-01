// configs
export {
  databaseConfig,
  setConfig,
  getConfig,
  addConfig,
  updateConfig,
} from "./configs/auth";
export { defaultTotpConfig } from "./configs/totp";

// constants
export {
  RoleEnum,
  baseRoleNames,
  baseRoleTypes,
  baseRoles,
} from "./constants/role";

// interfaces
export { AuthMethod, AuthMethod as AuthMethodEnum } from "./interfaces/auth";
export type { AuthConfig } from "./interfaces/authConfig";
export type {
  ITotpSecret,
  ITotpConfig,
  ITotpValidation,
  ITotpResponse,
} from "./interfaces/totp";

// middlewares
export { authenticateUser } from "./middlewares/auth";

// models
export {
  AuthDetails,
  type AuthDetails as AuthDetailsType,
} from "./models/authDetail";
// Passkey removed
export { Password, type Password as PasswordType } from "./models/password";
export {
  ResetPassword,
  type ResetPassword as ResetPasswordType,
} from "./models/resetPassword";
export { Role, type Role as RoleModelType } from "./models/role";
export {
  EmailOtp,
  type EmailOtp as EmailOtpType,
} from "./models/emailOtp";
// TOTP model kept for recovery only (no export)

// processors
export { regenerateRecoveryCodesProcessor } from "./processors/recovery/regenerateRecoveryCodes";
export { validateRecoveryPhraseProcessor } from "./processors/recovery/validateRecoveryPhrase";
export { generateTotpProcessor } from "./processors/totp/generateTotp";
export { sendForgotPasswordEmailProcessor } from "./processors/email/sendForgotPasswordEmail";
export { sendResetPasswordEmailProcessor } from "./processors/email/sendResetPasswordEmail";
export { sendOtpEmailProcessor } from "./processors/email/sendOtpEmail";

// routes
export { registerAuthRoutes } from "./routes/auth";

// schemas
export {
  RegistrationResponseJSONSchema,
  validateSignupSchema,
  validateOtpInitiationSchema,
  validateOtpInputSchema,
  validateEmailSigninSchema,
  validateFactorSigninSchema,
  validateLoginSchema,
  validateEmailSchema,
  validateUpdateAuthPreferenceSchema,
  validateAccountRecoverySchema,
  validateGetRecoveryCodesSchema,
} from "./schemas/auth";
export { forgotPasswordSchema, resetPasswordSchema } from "./schemas/password";
export { disable2FASchema, validateOtpSchema } from "./schemas/totp";

// services
export { emailSigninService } from "./services/auth";
export { firstFactorSigninService } from "./services/auth";
export { secondFactorSigninService } from "./services/auth";
export { signupService } from "./services/auth";
export { updateAuthPreferenceService } from "./services/auth";
export { accountRecoveryService } from "./services/auth";
export { getAccountRecoveryCodesService } from "./services/auth";
export { initiateOtpService } from "./services/auth";
export { verifyOtpService } from "./services/auth";
export { refreshAccessTokenService } from "./services/auth";
export { changeCurrentAuthMethodService } from "./services/auth";
export { logoutService } from "./services/auth";
export { forgotPasswordService } from "./services/auth";
export { resetPasswordService } from "./services/auth";
export { disable2FAService } from "./services/auth";
export { validateOtpService } from "./services/totp";

// utils
export { createToken, verifyToken } from "./utils/security/jwt";
export { default as generateToken } from "./utils/security/generateToken";
