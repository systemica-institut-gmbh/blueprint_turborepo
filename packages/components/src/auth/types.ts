export interface SignInCredentials {
  email: string;
  password: string;
}

export interface SignUpFormData {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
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
  onGoogleSignIn?: () => void;
  onBackToHome?: () => void;
  userName?: string;
  userSubtitle?: string;
  userAvatar?: string;
}

export interface SignUpProps {
  onSubmit?: (data: SignUpFormData) => void;
  onGoogleSignUp?: () => void;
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
