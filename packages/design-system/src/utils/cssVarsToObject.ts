/**
 * Convert CSS variables object to a flat object for use in JavaScript
 */
export function cssVarsToObject(cssVars: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  
  for (const [key, value] of Object.entries(cssVars)) {
    // Remove -- prefix and convert to camelCase
    const cleanKey = key.replace(/^--/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    result[cleanKey] = value;
  }
  
  return result;
}

/**
 * Get CSS variable value from a CSS variables object
 */
export function getCSSVar(cssVars: Record<string, string>, varName: string): string | undefined {
  const key = varName.startsWith('--') ? varName : `--${varName}`;
  return cssVars[key];
}