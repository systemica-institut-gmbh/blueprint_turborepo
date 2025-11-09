import type { ReactNode } from 'react';

export interface FooterLink {
  name: string;
  href: string;
}

export interface FooterSection {
  title: string;
  links: FooterLink[];
}


export interface FooterProps {
  /** Logo image URL */
  logo?: string;

  /** Logo alt text */
  logoAlt?: string;

  /** Description text shown under logo */
  description?: string;

  /** Footer link sections */
  sections?: FooterSection[];

  /** Custom className */
  className?: string;

  /** Show top border */
  showBorder?: boolean;
}