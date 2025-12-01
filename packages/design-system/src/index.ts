// Root barrel for @repo/design-system

// Tokens (objects + type aliases)
import { colors } from "./tokens/colors";
import { typography } from "./tokens/typography";
import { spacing } from "./tokens/spacing";
import { shadows } from "./tokens/shadows";
import { borders } from "./tokens/borders";
export { colors, typography, spacing, shadows, borders };
export type Colors = typeof colors;
export type Typography = typeof typography;
export type Spacing = typeof spacing;
export type Shadows = typeof shadows;
export type Borders = typeof borders;

// Themes
export { defaultTheme } from "./themes/default";
export { darkTheme } from "./themes/dark";
export type { Theme } from "./themes/types";

// CSS helpers
export {
  themeToCSSVariables,
  generateCSSFromTheme,
  getThemeCSSVariables,
  getThemeCSSVariables as getCSSVariables,
} from "./css/variables";

// Utils
export { cssVarsToObject, getCSSVar } from "./utils/cssVarsToObject";
export { getColor, getTypography, getSpacing } from "./utils/tokenUtils";
