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
  passwordRules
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
  RecoveryCodeProps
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