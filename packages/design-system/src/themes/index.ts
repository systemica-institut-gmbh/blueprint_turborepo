export { defaultTheme } from './default';
export { darkTheme } from './dark';

// Import for the type definition
import { defaultTheme } from './default';
export type Theme = typeof defaultTheme;