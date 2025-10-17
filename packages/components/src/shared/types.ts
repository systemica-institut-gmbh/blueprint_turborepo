import type { ReactNode } from 'react';

/**
 * Shared types for header components across platforms
 */

export interface MenuItem {
  title: string;
  url: string;
  description?: string;
  icon?: ReactNode;
  items?: MenuItem[];
}

export interface HeaderAuthConfig {
  login: {
    title: string;
    url: string;
  };
  signup: {
    title: string;
    url: string;
  };
}

export interface BaseHeaderProps {
  /** Logo element or image URL */
  logo?: ReactNode | string;

  /** Logo for scrolled state (smaller/icon version) */
  logo2?: ReactNode | string;

  /** Logo for mobile (even smaller version) */
  logo3?: ReactNode | string;

  /** Menu items configuration */
  menu?: MenuItem[];

  /** Authentication buttons configuration */
  auth?: HeaderAuthConfig;

  /** Custom className */
  className?: string;
}
