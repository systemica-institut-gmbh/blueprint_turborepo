// Header Components
export { Header } from './header';
export type { HeaderProps, MenuItem } from './header';

// Cookie Components
export { CookieBanner } from './cookie';
export type { CookieBannerProps, CookieBannerTexts } from './cookie';

// Footer Components
export { Footer } from './footer';
export type { FooterProps, FooterSection, FooterLink } from './footer';

// Auth Components
export {
  SignIn,
  SignUp,
  GoogleSignUpFlow,
  PasswordInput,
  PasswordValidation,
  RecoveryCode,
  passwordRules,
  // New auth flow components
  OTPVerification,
  RecoveryCodes,
  PasskeyButton,
  AuthMethodSelector,
  PasswordSignUpFlow,
  PasskeySignUpFlow,
  SignInFlow,
  // WebAuthn utilities
  isWebAuthnAvailable,
  isPlatformAuthenticatorAvailable,
  prepareCreationOptions,
  prepareRequestOptions,
  createPasskey,
  getPasskey,
  convertCredentialToJSON,
  // Recovery utilities
  formatRecoveryCodes,
  downloadRecoveryCodes,
  copyToClipboard
} from './auth';
export type {
  SignInProps,
  SignUpProps,
  GoogleSignUpFlowProps,
  SignInCredentials,
  SignUpFormData,
  GoogleSignUpData,
  AuthStep,
  GoogleSignUpStep,
  PasswordInputProps,
  PasswordValidationProps,
  RecoveryCodeProps,
  // New auth types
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
  SignInData
} from './auth';

// Calendar Components
export { Calendar } from './calendar';
export type { CalendarProps } from './calendar';

// Theme Components
export { ThemeProvider, ThemeSwitcher } from './theme';
export type { ThemeProviderProps } from './theme';

// Common Components
export { InfiniteScroll, FetchingOverlay, TypewriterText } from './common';
export type { InfiniteScrollProps } from './common';

// Form Components
export { ZodFormWrapper } from './form';
export type { ZodFormWrapperProps, UseFormReturn } from './form';

// Page Components
export { NotFound } from './pages';
export type { NotFoundProps } from './pages';

// Hero Section Components
export { HeroSection } from './hero-section';
export type { HeroSectionProps } from './hero-section';

// Menu CTA Components
export { MenuCTA } from './menu-cta';
export type { MenuCTAProps, CTAContent } from './menu-cta';

// FAQ Components
export { FAQ } from './faq';
export type { FAQProps, FAQItem } from './faq';

// Contact Components
export { Contact, IconFeature } from './contact';
export type { ContactProps, ContactFormData, IconFeatureProps } from './contact';

// Text Feature Components
export { TextFeature } from './text-feature';
export type { TextFeatureProps, FeatureItem } from './text-feature';

// Credentials Components
export { Credentials } from './credentials';
export type { CredentialsProps, Testimonial } from './credentials';