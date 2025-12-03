// Existing components
export { SignIn } from "./SignIn";
export { SignUp } from "./SignUp";
export { GoogleSignUpFlow } from "./GoogleSignUpFlow";
export { PasswordInput, passwordRules } from "./PasswordInput";
export { PasswordValidation } from "./PasswordValidation";
export { RecoveryCode } from "./RecoveryCode";

// New auth flow components
export { OTPVerification } from "./OTPVerification";
export { RecoveryCodes } from "./RecoveryCodes";
export { PasskeyButton } from "./PasskeyButton";
export { AuthMethodSelector } from "./AuthMethodSelector";
export { PasswordSignUpFlow } from "./PasswordSignUpFlow";
export { PasskeySignUpFlow } from "./PasskeySignUpFlow";
export { SignInFlow } from "./SignInFlow";

// Utilities
export * from "./utils/webauthn";
export * from "./utils/recovery";
export * from "./utils/mockPasskey";

// Existing types
export type {
  SignInProps,
  SignUpProps,
  GoogleSignUpFlowProps,
  SignInCredentials,
  SignUpFormData,
  GoogleSignUpData,
  AuthStep,
  GoogleSignUpStep,
} from "./types";
export type { PasswordInputProps } from "./PasswordInput";
export type { PasswordValidationProps } from "./PasswordValidation";
export type { RecoveryCodeProps } from "./RecoveryCode";

// New types
export type {
  AuthMethod,
  PasswordSignUpStep,
  PasskeySignUpStep,
  SignInStep,
  OTPVerificationProps,
  RecoveryCodesProps,
  PasskeyButtonProps,
  AuthMethodSelectorProps,
  PasswordSignUpFlowProps,
  PasswordSignUpData,
  PasskeySignUpFlowProps,
  PasskeySignUpData,
  SignInFlowProps,
  SignInData,
} from "./types";
