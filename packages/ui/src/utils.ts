import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Utility function to merge Tailwind CSS classes
 * Combines clsx for conditional classes and tailwind-merge for deduplication
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Create CSS custom properties from design tokens
 */
export function createCSSProperties(tokens: Record<string, any>, prefix: string = '--'): Record<string, string> {
  const result: Record<string, string> = {};
  
  function flatten(obj: Record<string, any>, parentKey: string = ''): void {
    Object.entries(obj).forEach(([key, value]) => {
      const newKey = parentKey ? `${parentKey}-${key}` : key;
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        flatten(value, newKey);
      } else {
        result[`${prefix}${newKey}`] = String(value);
      }
    });
  }
  
  flatten(tokens);
  return result;
}