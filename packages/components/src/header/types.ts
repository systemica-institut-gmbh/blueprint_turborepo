import type { ReactNode } from 'react';

export interface MenuItem {
  name: string;
  href?: string;
  columns?: MenuColumn[];
  content?: ReactNode;
}

export interface MenuColumn {
  title: string;
  main: MenuLink[];
  bottom?: MenuLink[];
  variant?: 'feature' | 'default';
}

export interface MenuLink {
  name: string;
  href: string;
  description?: string;
  icon?: ReactNode;
}

export interface HeaderProps {
  /** Logo image URL (used when not scrolled) */
  logo?: string;
  
  /** Icon logo URL (used when scrolled) */
  iconLogo?: string;
  
  /** Menu items configuration */
  menus?: MenuItem[];
  
  /** Show authentication buttons */
  showAuthButtons?: boolean;
  
  /** CTA button text */
  ctaText?: string;
  
  /** CTA button link */
  ctaHref?: string;
  
  /** Sign in button text */
  signInText?: string;
  
  /** Sign in button link */
  signInHref?: string;
  
  /** Custom className */
  className?: string;
  
  /** Scroll threshold (in pixels) before header style changes */
  scrollThreshold?: number;
}