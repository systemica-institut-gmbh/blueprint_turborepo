import type { ReactNode } from 'react';

export interface MenuLink {
  name: string;
  href: string;
  description?: string;
  icon?: ReactNode;
}

export interface MenuColumn {
  title: string;
  main: MenuLink[];
  bottom?: MenuLink[];
  variant?: 'feature' | 'default' | string;
}

export interface MenuItem {
  name: string;
  href?: string;
  columns?: MenuColumn[];
  content?: ReactNode;
}

export interface HeaderProps {
  /** Logo element (string path or ReactNode) */
  logo: string | ReactNode;

  /** Optional logo icon for scrolled state (string path or ReactNode) */
  logoIcon?: string | ReactNode;

  /** Menu items configuration */
  menus: MenuItem[];

  /** Custom className */
  className?: string;

  /** Optional MenuCTA content */
  ctaContent?: ReactNode;

  /** Show MenuCTA banner */
  showCta?: boolean;

  /** MenuCTA initial background color */
  ctaInitialBgColor?: string;

  /** MenuCTA initial text color */
  ctaInitialTextColor?: string;

  /** MenuCTA final background color */
  ctaFinalBgColor?: string;

  /** MenuCTA final text color */
  ctaFinalTextColor?: string;

  /** MenuCTA link color */
  ctaLinkColor?: string;

  /** MenuCTA transition delay in ms */
  ctaTransitionDelay?: number;
}