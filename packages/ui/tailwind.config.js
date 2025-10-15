import { defaultTheme } from '@repo/design-system';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    // Add other content paths as needed
  ],
  theme: {
    extend: {
      // Font families from your design system
      fontFamily: {
        primary: defaultTheme.typography['font-family'].split(','),
        secondary: defaultTheme.typography['font-family-secondary'].split(','),
        mono: defaultTheme.typography['font-family-mono'].split(','),
      },

      // Colors from your design system
      colors: {
        // Primary brand colors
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

        // Semantic colors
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

        // Text colors
        'text-primary': defaultTheme.colors['text-primary'],
        'text-secondary': defaultTheme.colors['text-secondary'],
        'text-muted': defaultTheme.colors['text-muted'],
        'text-inverse': defaultTheme.colors['text-inverse'],

        // Background colors
        background: {
          DEFAULT: defaultTheme.colors.background,
          secondary: defaultTheme.colors['background-secondary'],
          muted: defaultTheme.colors['background-muted'],
          overlay: defaultTheme.colors['background-overlay'],
        },

        // Border colors
        border: {
          DEFAULT: defaultTheme.colors.border,
          secondary: defaultTheme.colors['border-secondary'],
          muted: defaultTheme.colors['border-muted'],
        },

        // Interactive colors
        link: {
          DEFAULT: defaultTheme.colors.link,
          hover: defaultTheme.colors['link-hover'],
          visited: defaultTheme.colors['link-visited'],
        },
      },

      // Spacing from your design system
      spacing: defaultTheme.spacing,

      // Font sizes from your design system
      fontSize: {
        xs: [defaultTheme.typography['font-size-xs'], { lineHeight: '1.4' }],
        sm: [defaultTheme.typography['font-size-sm'], { lineHeight: '1.4' }],
        base: [defaultTheme.typography['font-size-base'], { lineHeight: '1.5' }],
        md: [defaultTheme.typography['font-size-md'], { lineHeight: '1.5' }],
        lg: [defaultTheme.typography['font-size-lg'], { lineHeight: '1.6' }],
        xl: [defaultTheme.typography['font-size-xl'], { lineHeight: '1.6' }],
        '2xl': [defaultTheme.typography['font-size-2xl'], { lineHeight: '1.3' }],
      },

      // Font weights from your design system
      fontWeight: {
        normal: defaultTheme.typography['font-weight-normal'],
        medium: defaultTheme.typography['font-weight-medium'],
        semibold: defaultTheme.typography['font-weight-semibold'],
        bold: defaultTheme.typography['font-weight-bold'],
      },

      // Box shadows from your design system
      boxShadow: defaultTheme.shadows,

      // Border radius from your design system
      borderRadius: defaultTheme.borders.radius,
    },
  },
  plugins: [],
};