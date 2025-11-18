import { defaultTheme } from '@repo/design-system';

/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    '../../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
    '../../../packages/components/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        primary: defaultTheme.typography['font-family'].split(','),
        secondary: defaultTheme.typography['font-family-secondary'].split(','),
        mono: defaultTheme.typography['font-family-mono'].split(','),
        'source-serif-4': ['var(--font-source-serif-4)', 'serif'],
        inter: ['var(--font-inter)', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: defaultTheme.colors.primary,
          foreground: defaultTheme.colors['primary-foreground'],
          hover: defaultTheme.colors['primary-hover'],
          active: defaultTheme.colors['primary-active'],
        },
        secondary: {
          DEFAULT: defaultTheme.colors.secondary,
          foreground: defaultTheme.colors['secondary-foreground'],
          hover: defaultTheme.colors['secondary-hover'],
        },
        success: {
          DEFAULT: defaultTheme.colors.success,
          foreground: defaultTheme.colors['success-foreground'],
          background: defaultTheme.colors['success-background'],
          border: defaultTheme.colors['success-border'],
        },
        warning: {
          DEFAULT: defaultTheme.colors.warning,
          foreground: defaultTheme.colors['warning-foreground'],
          background: defaultTheme.colors['warning-background'],
          border: defaultTheme.colors['warning-border'],
        },
        danger: {
          DEFAULT: defaultTheme.colors.danger,
          foreground: defaultTheme.colors['danger-foreground'],
          background: defaultTheme.colors['danger-background'],
          border: defaultTheme.colors['danger-border'],
        },
        info: {
          DEFAULT: defaultTheme.colors.info,
          foreground: defaultTheme.colors['info-foreground'],
          background: defaultTheme.colors['info-background'],
          border: defaultTheme.colors['info-border'],
        },
        'text-primary': defaultTheme.colors['text-primary'],
        'text-secondary': defaultTheme.colors['text-secondary'],
        'text-muted': defaultTheme.colors['text-muted'],
        'text-inverse': defaultTheme.colors['text-inverse'],
        background: {
          DEFAULT: defaultTheme.colors.background,
          secondary: defaultTheme.colors['background-secondary'],
          muted: defaultTheme.colors['background-muted'],
          overlay: defaultTheme.colors['background-overlay'],
        },
        border: {
          DEFAULT: defaultTheme.colors.border,
          secondary: defaultTheme.colors['border-secondary'],
          muted: defaultTheme.colors['border-muted'],
        },
        link: {
          DEFAULT: defaultTheme.colors.link,
          hover: defaultTheme.colors['link-hover'],
          visited: defaultTheme.colors['link-visited'],
        },
      },
      spacing: defaultTheme.spacing,
      fontSize: {
        xs: [defaultTheme.typography['font-size-xs'], { lineHeight: '1.4' }],
        sm: [defaultTheme.typography['font-size-sm'], { lineHeight: '1.4' }],
        base: [defaultTheme.typography['font-size-base'], { lineHeight: '1.5' }],
        md: [defaultTheme.typography['font-size-md'], { lineHeight: '1.5' }],
        lg: [defaultTheme.typography['font-size-lg'], { lineHeight: '1.6' }],
        xl: [defaultTheme.typography['font-size-xl'], { lineHeight: '1.6' }],
        '2xl': [defaultTheme.typography['font-size-2xl'], { lineHeight: '1.3' }],
      },
      fontWeight: {
        normal: defaultTheme.typography['font-weight-normal'],
        medium: defaultTheme.typography['font-weight-medium'],
        semibold: defaultTheme.typography['font-weight-semibold'],
        bold: defaultTheme.typography['font-weight-bold'],
      },
      boxShadow: defaultTheme.shadows,
      borderRadius: defaultTheme.borders.radius,
    },
  },
  plugins: [],
};

export default config;
