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
export type { AuthMethod as AuthMethodEnum } from "./interfaces/auth";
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
  AuthDetail,
  type AuthDetail as AuthDetailType,
} from "./models/authDetail";
export { Passkey, type Passkey as PasskeyType } from "./models/passkey";
export { Password, type Password as PasswordType } from "./models/password";
export {
  ResetPassword,
  type ResetPassword as ResetPasswordType,
} from "./models/resetPassword";
export { Role, type Role as RoleModelType } from "./models/role";
export { Totp, type Totp as TotpType } from "./models/totp";

// processors
export { getGoogleAuthClientProcessor } from "./processors/google/getOAuthClient";
export { getGoogleUserProfileProcessor } from "./processors/google/getUserProfile";
export { verifyGoogleIdTokenProcessor } from "./processors/google/verifyIdToken";
export { verifyPasskeyResponseProcessor } from "./processors/passkey/verifyPasskeyResponse";
export { regenerateRecoveryCodesProcessor } from "./processors/recovery/regenerateRecoveryCodes";
export { validateRecoveryPhraseProcessor } from "./processors/recovery/validateRecoveryPhrase";
export { generateTotpProcessor } from "./processors/totp/generateTotp";
export { validateTotpProcessor } from "./processors/totp/validateTotp";

// routes
export { registerAuthRoutes } from "./routes/auth";

// schemas
export {
  RegistrationResponseJSONSchema,
  validateSignupSchema,
  validateOtpInitiationSchema,
  validateOtpInputSchema,
  validateGoogleFlowSchema,
  validateGoogleSchema,
  validateEmailSigninSchema,
  validateFactorSigninSchema,
  validateLoginSchema,
  validatePasskeySignupOptionSchema,
  validateEmailSchema,
  validateUpdateAuthPreferenceSchema,
  validateAccountRecoverySchema,
  validateGetRecoveryCodesSchema,
} from "./schemas/auth";
export { forgotPasswordSchema, resetPasswordSchema } from "./schemas/password";
export {
  disable2FASchema,
  validateOtpSchema,
  validateGetTotpSchema,
  updateOtpSchema,
} from "./schemas/totp";

// services
export { emailSigninService } from "./services/auth";
export { firstFactorSigninService } from "./services/auth";
export { secondFactorSigninService } from "./services/auth";
export { signupService } from "./services/auth";
export { updateAuthPreferenceService } from "./services/auth";
export { accountRecoveryService } from "./services/auth";
export { getAccountRecoveryCodesService } from "./services/auth";
export { googleFlowService } from "./services/auth";
export { googleAuthRedirectService } from "./services/auth";
export { initiateOtpService } from "./services/auth";
export { verifyOtpService } from "./services/auth";
export { refreshAccessTokenService } from "./services/auth";
export { changeCurrentAuthMethodService } from "./services/auth";
export { logoutService } from "./services/auth";
export { forgotPasswordService } from "./services/auth";
export { resetPasswordService } from "./services/auth";
export { disable2FAService } from "./services/auth";
export { getTotpService } from "./services/totp";
export { getTotpStatusService } from "./services/totp";
export { updateOtpService } from "./services/totp";
export { validateOtpService } from "./services/totp";
export { generateRegistrationOptionService } from "./services/passkey";
export { generateSigninOptionService } from "./services/passkey";
export { generateRegistrationOptionService as _genRegOpt } from "./services/passkey";
export { generateSigninOptionService as _genSignOpt } from "./services/passkey";

// utils
export { createToken, verifyToken } from "./utils/security/jwt";
export { default as generateToken } from "./utils/security/generateToken";
