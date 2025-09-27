import type { Theme } from '../themes';

/**
 * Convert a theme object to CSS custom properties
 */
export function themeToCSSVariables(theme: Theme, prefix: string = '--'): Record<string, string> {
  const cssVariables: Record<string, string> = {};
  
  function processObject(obj: any, currentPath: string = '') {
    for (const [key, value] of Object.entries(obj)) {
      const path = currentPath ? `${currentPath}-${key}` : key;
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        processObject(value, path);
      } else {
        cssVariables[`${prefix}${path}`] = String(value);
      }
    }
  }
  
  processObject(theme);
  return cssVariables;
}

/**
 * Generate CSS string from theme
 */
export function generateCSSFromTheme(theme: Theme, selector: string = ':root'): string {
  const variables = themeToCSSVariables(theme);
  
  const cssRules = Object.entries(variables)
    .map(([property, value]) => `  ${property}: ${value};`)
    .join('\n');
    
  return `${selector} {\n${cssRules}\n}`;
}

/**
 * Generate CSS variables object for email/PDF templates (backward compatibility)
 */
export function getLegacyCSSVariables(theme: Theme): Record<string, string> {
  return {
    // Colors
    '--primary-color': theme.colors.primary,
    '--link-color': theme.colors.link,
    '--heading-color': theme.colors['text-primary'],
    '--text-color': theme.colors['text-primary'],
    '--muted-text-color': theme.colors['text-muted'],
    '--dark-text-color': theme.colors['text-primary'],
    '--footer-text-color': theme.colors['footer-text'],
    '--footer-name-color': theme.colors['footer-text'],
    '--greeting-text-color': theme.colors['greeting-text'],
    '--closing-name-color': theme.colors['closing-name'],
    '--warning-color': theme.colors.danger,
    '--white-color': theme.colors.white,
    '--secondary-color': theme.colors.secondary,
    '--light-background-color': theme.colors['light-background'],
    '--background-color': theme.colors.background,
    
    // Semantic alert colors
    '--warning-background': theme.colors['warning-background'],
    '--warning-accent': theme.colors.warning,
    '--info-background': theme.colors['info-background'],
    '--info-accent': theme.colors.info,
    '--danger-background': theme.colors['danger-background'],
    '--danger-accent': theme.colors.danger,
    
    // Typography
    '--font-family': theme.typography['font-family'],
    '--font-size-10': theme.typography['font-size-xs'],
    '--font-size-12': theme.typography['font-size-sm'],
    '--font-size-14': theme.typography['font-size-base'],
    '--font-size-16': theme.typography['font-size-md'],
    '--font-size-18': theme.typography['font-size-lg'],
    '--font-size-20': theme.typography['font-size-xl'],
    '--font-size-24': theme.typography['font-size-2xl'],
    
    '--font-weight-500': theme.typography['font-weight-medium'],
    '--font-weight-600': theme.typography['font-weight-semibold'],
    '--font-weight-700': theme.typography['font-weight-bold'],
  };
}
