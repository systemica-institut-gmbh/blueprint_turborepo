import { colors } from "../tokens/colors";
import { typography } from "../tokens/typography";
import { spacing } from "../tokens/spacing";
import { shadows } from "../tokens/shadows";
import { borders } from "../tokens/borders";

export const darkTheme = {
  colors: {
    // Semantic color mappings for dark mode
    primary: colors.primary[400],
    "primary-foreground": colors.neutral[900],
    "primary-hover": colors.primary[300],
    "primary-active": colors.primary[200],

    secondary: colors.secondary[400],
    "secondary-foreground": colors.neutral[900],
    "secondary-hover": colors.secondary[300],

    success: colors.success[400],
    "success-foreground": colors.neutral[900],
    "success-background": colors.success[950],
    "success-border": colors.success[800],

    warning: colors.warning[400],
    "warning-foreground": colors.neutral[900],
    "warning-background": colors.warning[950],
    "warning-border": colors.warning[800],

    danger: colors.danger[400],
    "danger-foreground": colors.neutral[900],
    "danger-background": colors.danger[950],
    "danger-border": colors.danger[800],

    info: colors.info[400],
    "info-foreground": colors.neutral[900],
    "info-background": colors.info[950],
    "info-border": colors.info[800],

    // Content colors
    "text-primary": colors.neutral[100],
    "text-secondary": colors.neutral[300],
    "text-muted": colors.neutral[400],
    "text-inverse": colors.neutral[900],

    // Background colors
    background: colors.neutral[900],
    "background-secondary": colors.neutral[800],
    "background-muted": colors.neutral[700],
    "background-overlay": "rgba(0, 0, 0, 0.8)",

    // Border colors
    border: colors.neutral[700],
    "border-secondary": colors.neutral[600],
    "border-muted": colors.neutral[800],

    // Interactive colors
    link: colors.info[400],
    "link-hover": colors.info[300],
    "link-visited": colors.info[500],
  },

  typography: {
    "font-family": typography.fontFamily.primary,
    "font-family-secondary": typography.fontFamily.secondary,
    "font-family-mono": typography.fontFamily.mono,

    "font-size-xs": "10px",
    "font-size-sm": "12px",
    "font-size-base": "14px",
    "font-size-md": "16px",
    "font-size-lg": "18px",
    "font-size-xl": "20px",
    "font-size-2xl": "24px",

    "font-weight-normal": typography.fontWeight.normal,
    "font-weight-medium": typography.fontWeight.medium,
    "font-weight-semibold": typography.fontWeight.semibold,
    "font-weight-bold": typography.fontWeight.bold,
  },

  spacing,
  shadows,
  borders,
} as const;
