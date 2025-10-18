import { colors, typography, spacing, shadows, borders } from '../tokens';

export const defaultTheme = {
  colors: {
    // Semantic color mappings
    primary: colors.primary[500],
    'primary-foreground': colors.neutral[0],
    'primary-hover': colors.primary[600],
    'primary-active': colors.primary[700],
    
    secondary: colors.secondary[500],
    'secondary-foreground': colors.neutral[0],
    'secondary-hover': colors.secondary[600],
    
    success: colors.success[500],
    'success-foreground': colors.neutral[0],
    'success-background': colors.success[50],
    'success-border': colors.success[200],
    
    warning: colors.warning[500],
    'warning-foreground': colors.neutral[900],
    'warning-background': colors.warning[50],
    'warning-border': colors.warning[200],
    
    danger: colors.danger[500],
    'danger-foreground': colors.neutral[0],
    'danger-background': colors.danger[50],
    'danger-border': colors.danger[200],
    
    info: colors.info[500],
    'info-foreground': colors.neutral[0],
    'info-background': colors.info[50],
    'info-border': colors.info[200],
    
    // Content colors
    'text-primary': colors.neutral[900],
    'text-secondary': colors.neutral[600],
    'text-muted': colors.neutral[500],
    'text-inverse': colors.neutral[0],
    
    // Background colors
    background: colors.neutral[0],
    'background-secondary': colors.neutral[50],
    'background-muted': colors.neutral[100],
    'background-overlay': 'rgba(0, 0, 0, 0.5)',
    
    // Border colors
    border: colors.neutral[200],
    'border-secondary': colors.neutral[300],
    'border-muted': colors.neutral[100],
    
    // Interactive colors
    link: colors.info[500],
    'link-hover': colors.info[600],
    'link-visited': colors.info[700],
    
    // Legacy mappings for backward compatibility
    white: colors.legacy.white,
    black: colors.legacy.black,
    'dark-gray': colors.legacy['dark-gray'],
    smoky: colors.legacy.smoky,
    gray: colors.legacy.gray,
    'footer-text': colors.legacy['footer-text'],
    'greeting-text': colors.legacy['greeting-text'],
    'closing-name': colors.legacy['closing-name'],
    'heading-color': colors.legacy.heading,
    'light-background': colors.legacy['light-background'],
  },
  
  typography: {
    'font-family': typography.fontFamily.primary,
    'font-family-secondary': typography.fontFamily.secondary,
    'font-family-mono': typography.fontFamily.mono,
    
    // Font sizes (using your existing pixel values for compatibility)
    'font-size-xs': '10px',
    'font-size-sm': '12px',
    'font-size-base': '14px',
    'font-size-md': '16px',
    'font-size-lg': '18px',
    'font-size-xl': '20px',
    'font-size-2xl': '24px',
    
    // Font weights
    'font-weight-normal': typography.fontWeight.normal,
    'font-weight-medium': typography.fontWeight.medium,
    'font-weight-semibold': typography.fontWeight.semibold,
    'font-weight-bold': typography.fontWeight.bold,
  },
  
  spacing,
  shadows,
  borders,
} as const; 