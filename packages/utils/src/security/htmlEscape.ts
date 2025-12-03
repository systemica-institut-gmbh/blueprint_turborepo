/**
 * HTML escaping utility for preventing XSS attacks
 */

/**
 * Escapes HTML characters to prevent XSS attacks
 * Optimized for performance with minimal allocations
 *
 * @param unsafe - The unsafe string to escape
 * @returns The escaped HTML string
 *
 * @example
 * ```typescript
 * escapeHtml('<script>alert("xss")</script>')
 * // Returns: '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
 * ```
 */
export function escapeHtml(unsafe: string): string {
  if (!unsafe) return unsafe;

  return (
    unsafe
      .replace(/&/g, "&amp;") // Must be first to avoid double-escaping
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;")
      .replace(/\0/g, "") // Remove null bytes
      // eslint-disable-next-line no-control-regex -- Intentionally removing control characters for security
      .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
  ); // Remove control characters
}
