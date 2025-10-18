import type { ReactNode } from 'react';

export interface FooterLink {
  name: string;
  href: string;
}

export interface FooterSection {
  title: string;
  links: FooterLink[];
}

export interface SocialLink {
  name: string;
  href: string;
  icon: ReactNode;
}

export interface FooterProps {
  /** Logo image URL */
  logo?: string;
  
  /** Logo alt text */
  logoAlt?: string;
  
  /** Description text shown under logo */
  description?: string;
  
  /** Copyright text (can include JSX) */
  copyright?: ReactNode;
  
  /** Footer link sections */
  sections?: FooterSection[];
  
  /** Social media links */
  socialLinks?: SocialLink[];
  
  /** Show newsletter signup */
  showNewsletter?: boolean;
  
  /** Newsletter heading */
  newsletterHeading?: string;
  
  /** Newsletter description */
  newsletterDescription?: string;
  
  /** Newsletter button text */
  newsletterButtonText?: string;
  
  /** Newsletter submit handler */
  onNewsletterSubmit?: (email: string) => Promise<void> | void;
  
  /** Custom className */
  className?: string;
  
  /** Show top border */
  showBorder?: boolean;
}