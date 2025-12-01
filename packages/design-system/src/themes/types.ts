export interface Theme {
  colors: Record<string, string>;
  typography: Record<string, string>;
  spacing?: Record<string, string>;
  shadows?: Record<string, string>;
  borders?: Record<string, string>;
}
