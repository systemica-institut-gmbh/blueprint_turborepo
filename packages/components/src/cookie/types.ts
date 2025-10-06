import type { ReactNode } from 'react';

export interface CookieBannerTexts {
  /** Main heading text */
  heading?: string;
  
  /** Description text */
  description: string;
  
  /** Accept button text */
  acceptText?: string;
  
  /** Decline button text */
  declineText?: string;
  
  /** Settings/Customize button text (optional) */
  settingsText?: string;
}

export interface CookieBannerProps {
  /** Text content for the banner */
  texts: CookieBannerTexts;
  
  /** Callback when user accepts cookies */
  onAccept: () => void;
  
  /** Callback when user declines cookies */
  onDecline: () => void;
  
  /** Optional callback when user clicks settings */
  onSettings?: () => void;
  
  /** Show settings button */
  showSettings?: boolean;
  
  /** Position of the banner */
  position?: 'top' | 'bottom';
  
  /** Custom className */
  className?: string;
  
  /** Variant style */
  variant?: 'default' | 'compact';
  
  /** Custom content (replaces default text layout) */
  customContent?: ReactNode;
}