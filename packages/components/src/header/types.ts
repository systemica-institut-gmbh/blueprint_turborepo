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

  /** Logo element for scrolled state (icon version) */
  logo2?: string | ReactNode;

  /** Menu items configuration */
  menus: MenuItem[];

  /** Authentication buttons configuration */
  auth?: {
    login: {
      title: string;
      url: string;
    };
    signup: {
      title: string;
      url: string;
    };
  };

  /** Custom className */
  className?: string;
}