export interface SignInCredentials {
  email: string;
  password: string;
}

export interface SignUpFormData {
  firstName: string;
  lastName: string;
  email: string;
  dob: string;
  password: string;
  confirmPassword: string;
}

export interface GoogleSignUpData {
  firstName: string;
  dateOfBirth: string;
  password: string;
  otp: string;
}

export interface SignInProps {
  onSubmit?: (email: string, password: string) => void;
  onBackToHome?: () => void;
  userName?: string;
  userSubtitle?: string;
  userAvatar?: string;
}

export interface SignUpProps {
  onSubmit?: (data: SignUpFormData) => void;
  onBackToHome?: () => void;
  userName?: string;
  userSubtitle?: string;
  userAvatar?: string;
}

export interface GoogleSignUpFlowProps {
  userEmail?: string;
  onComplete?: (data: GoogleSignUpData) => void;
  onBackToHome?: () => void;
  onResendOTP?: () => void;
}

export type AuthStep = 'signin' | 'signup' | 'google-signup-flow';

export type GoogleSignUpStep = 'personal-info' | 'otp-verification' | 'password-setup' | 'complete';

export type AuthMethod = 'password' | 'passkey';

export type PasswordSignUpStep = 'email' | 'verify-otp' | 'recovery-codes' | 'personal-info' | 'password' | 'complete';

export type PasskeySignUpStep = 'personal-info' | 'create-passkey' | 'recovery-codes' | 'complete';

export type SignInStep = 'email' | 'auth-method' | 'password' | 'passkey';

export interface OTPVerificationProps {
  email: string;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<void>;
  onBack?: () => void;
  loading?: boolean;
}

export interface RecoveryCodesProps {
  codes: string[];
  onConfirm: () => void;
  onBack?: () => void;
}

export interface PasskeyButtonProps {
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
  text?: string;
  variant?: 'primary' | 'outline';
}

export interface AuthMethodSelectorProps {
  availableMethods: AuthMethod[];
  onSelectMethod: (method: AuthMethod) => void;
  onBack?: () => void;
  progressPercentage?: number;
}

export interface PasswordSignUpFlowProps {
  onComplete: (data: PasswordSignUpData) => void;
  onBackToHome?: () => void;
}

export interface PasswordSignUpData {
  email: string;
  firstName: string;
  lastName: string;
  dob: string;
  password: string;
  otp: string;
  recoveryCodes: string[];
}

export interface PasskeySignUpFlowProps {
  onComplete: (data: PasskeySignUpData) => void;
  onBackToHome?: () => void;
  onGetSignupOptions: (data: { email: string; firstName: string; lastName: string }) => Promise<any>;
}

export interface PasskeySignUpData {
  email: string;
  firstName: string;
  lastName: string;
  dob: string;
  passkeyResponse: any;
  recoveryCodes: string[];
}

export interface SignInFlowProps {
  onComplete: (data: SignInData) => void;
  onBackToHome?: () => void;
  onSubmitEmail: (email: string) => Promise<AuthMethod[]>;
  onPasswordSignin: (password: string) => Promise<void>;
  onPasskeySignin?: (passkeyResponse: any) => Promise<void>;
  onGetSigninOptions?: () => Promise<any>;
}

export interface SignInData {
  email: string;
  authMethod: AuthMethod;
}
