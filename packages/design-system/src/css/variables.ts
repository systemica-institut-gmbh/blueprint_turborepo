import type { Theme } from "../themes/types";

/**
 * Convert a theme object to CSS custom properties
 */
export function themeToCSSVariables(
  theme: Theme,
  prefix: string = "--",
): Record<string, string> {
  const cssVariables: Record<string, string> = {};

  function processObject(obj: any, currentPath: string = "") {
    for (const [key, value] of Object.entries(obj)) {
      const path = currentPath ? `${currentPath}-${key}` : key;

      if (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
      ) {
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
export function generateCSSFromTheme(
  theme: Theme,
  selector: string = ":root",
): string {
  const variables = themeToCSSVariables(theme);

  const cssRules = Object.entries(variables)
    .map(([property, value]) => `  ${property}: ${value};`)
    .join("\n");

  return `${selector} {\n${cssRules}\n}`;
}

/**
 * Generate CSS variables object for email/PDF templates
 */
export function getThemeCSSVariables(theme: Theme): Record<string, string> {
  return {
    // Colors - Primary
    "--primary-color": theme.colors.primary as string,
    "--link-color": theme.colors.link as string,
    "--heading-color": theme.colors["text-primary"] as string,
    "--text-color": theme.colors["text-primary"] as string,
    "--text-color-primary": theme.colors["text-primary"] as string,
    "--text-color-secondary": theme.colors["text-secondary"] as string,
    "--muted-text-color": theme.colors["text-muted"] as string,
    "--dark-text-color": theme.colors["text-primary"] as string,

    // Footer specific
    "--footer-text-color": (theme.colors["footer-text"] ??
      theme.colors["text-secondary"] ??
      "#666666") as string,
    "--footer-name-color": (theme.colors["footer-text"] ??
      theme.colors["text-secondary"] ??
      "#666666") as string,

    // Greeting/Closing
    "--greeting-text-color": (theme.colors["greeting-text"] ??
      theme.colors["text-primary"] ??
      "#000000") as string,
    "--closing-name-color": (theme.colors["closing-name"] ??
      theme.colors["text-primary"] ??
      "#000000") as string,

    // Status colors
    "--warning-color": theme.colors.danger as string,
    "--white-color": theme.colors.white ?? "#ffffff",
    "--secondary-color": theme.colors.secondary as string,
    "--light-background-color":
      theme.colors["light-background"] ??
      theme.colors["background-secondary"] ??
      theme.colors.background ??
      "#ffffff",
    "--background-color": theme.colors.background as string,

    // Semantic alert colors
    "--warning-background": theme.colors["warning-background"] as string,
    "--warning-accent": theme.colors.warning as string,
    "--info-background": theme.colors["info-background"] as string,
    "--info-accent": theme.colors.info as string,
    "--danger-background": theme.colors["danger-background"] as string,
    "--danger-accent": theme.colors.danger as string,

    // Convenience color aliases used by PDF templates
    "--color-smoky": (theme.colors as any).smoky as string,
    "--color-gray": (theme.colors as any).gray as string,
    "--color-dark-gray": (theme.colors as any)["dark-gray"] as string,

    // Typography
    "--font-family": theme.typography["font-family"] as string,
    "--font-size-10": theme.typography["font-size-xs"] ?? "10px",
    "--font-size-12": theme.typography["font-size-sm"] ?? "12px",
    "--font-size-14": theme.typography["font-size-base"] ?? "14px",
    "--font-size-16": theme.typography["font-size-md"] ?? "16px",
    "--font-size-18": theme.typography["font-size-lg"] ?? "18px",
    "--font-size-20": theme.typography["font-size-xl"] ?? "20px",
    "--font-size-24": theme.typography["font-size-2xl"] ?? "24px",
    "--font-weight-500": theme.typography["font-weight-medium"] as string,
    "--font-weight-600": theme.typography["font-weight-semibold"] as string,
    "--font-weight-700": theme.typography["font-weight-bold"] as string,
  };
}
