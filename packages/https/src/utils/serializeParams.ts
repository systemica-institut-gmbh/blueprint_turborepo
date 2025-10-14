/**
 * Serialize params into RFC3986-safe query string.
 * - Arrays use [] notation: key[]=a&key[]=b
 * - Nested objects via bracket notation: user[name]=x
 */
export function serializeParams(params: Record<string, unknown>): string {
  const parts: string[] = [];

  const encode = (v: string) =>
    encodeURIComponent(v).replace(
      /[!'()*]/g,
      (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
    );

  const add = (key: string, value: unknown) => {
    if (value === undefined || value === null) return;
    if (value instanceof Date) {
      parts.push(`${encode(key)}=${encode(value.toISOString())}`);
    } else if (typeof value === "object") {
      // handled in buildParam
    } else {
      parts.push(`${encode(key)}=${encode(String(value))}`);
    }
  };

  const buildParam = (prefix: string, value: unknown) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      for (const v of value) buildParam(`${prefix}[]`, v);
      return;
    }
    if (value instanceof Date) {
      add(prefix, value);
      return;
    }
    if (typeof value === "object") {
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        buildParam(`${prefix}[${k}]`, v);
      }
      return;
    }
    add(prefix, value);
  };

  for (const [key, value] of Object.entries(params)) {
    buildParam(key, value);
  }

  return parts.join("&");
}
