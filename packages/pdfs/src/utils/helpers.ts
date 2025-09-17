import type { CachedAsset } from "../interfaces";

export const formatDate = (dateStr: string): string => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return ""; // Return empty string instead of original

  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0"); // months are 0-indexed
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
};

export const addDays = (dateStr: string, days: number): string => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return ""; // Return empty string instead of original

  d.setDate(d.getDate() + days);

  return d.toISOString().split("T")[0] || ""; // Add fallback for undefined
};

export const calculateDueDate = (
  creationDate: string,
  dueDays: number
): string => {
  const dueDate = addDays(creationDate, dueDays);
  return formatDate(dueDate);
};

export const calculateInvoiceTotal = (
  invoiceLineItems: Array<{ lineTotal: string }>
): string => {
  if (!invoiceLineItems || !Array.isArray(invoiceLineItems)) {
    return "0.00";
  }

  const total = invoiceLineItems.reduce((sum, item) => {
    const lineTotal = parseFloat(item.lineTotal) || 0;
    return sum + lineTotal;
  }, 0);

  return total.toFixed(2);
};

/**
 * Template name mapping/override configuration
 * Maps contentFileName to actual template file names
 */
const templateNameMapping: Record<string, string> = {
  creditNote: "invoice", // creditNote uses invoice.html template
};

/**
 * Gets the actual template file name to use, considering any overrides
 * @param contentFileName - The requested content file name
 * @returns The actual template file name to use
 */
export const getTemplateName = (contentFileName: string): string => {
  return templateNameMapping[contentFileName] || contentFileName;
};

/**
 * Checks if a cached asset has expired based on TTL
 * @param cachedAsset - The cached asset to check
 * @param ttlMs - TTL in milliseconds
 * @returns true if expired, false otherwise
 */
export const isExpired = (cachedAsset: CachedAsset, ttlMs: number): boolean => {
  return Date.now() - cachedAsset.createdAt > ttlMs;
};

/**
 * Removes expired entries from the cache
 * @param cache - The cache map to clean
 * @param ttlMs - TTL in milliseconds
 */
export const cleanupExpiredEntries = (
  cache: Map<string, CachedAsset>
): void => {
  const now = Date.now();
  const expiredKeys: string[] = [];

  for (const [key, asset] of cache.entries()) {
    if (now > asset.expiresAt) {
      expiredKeys.push(key);
    }
  }

  expiredKeys.forEach((key) => {
    cache.delete(key);
    console.info(`Removed expired cache entry: ${key}`);
  });
};

/**
 * Removes least recently used entries when cache is at capacity
 * @param cache - The cache map to clean
 * @param maxSize - Maximum cache size
 */
export const evictLeastRecentlyUsed = (
  cache: Map<string, CachedAsset>,
  maxSize: number
): void => {
  if (cache.size < maxSize) {
    return;
  }

  // Find the least recently used entry
  let oldestKey: string | null = null;
  let oldestTime = Date.now();

  for (const [key, asset] of cache.entries()) {
    if (asset.lastAccessed < oldestTime) {
      oldestTime = asset.lastAccessed;
      oldestKey = key;
    }
  }

  if (oldestKey) {
    cache.delete(oldestKey);
    console.info(`Evicted LRU cache entry: ${oldestKey}`);
  }
};

/**
 * CSS Variables utility - handles both replacement and generation
 * @param cssVariables - CSS variables object
 * @param content - Optional HTML content to process (for replacement)
 * @returns If content provided: processed HTML with variables replaced
 *          If no content: CSS string with :root block containing variables
 */
export const replaceCssVariables = (
  cssVariables: Record<string, string>,
  content?: string
): string => {
  const entries = Object.entries(cssVariables);

  if (entries.length === 0) {
    return content || "";
  }

  // If content is provided, replace CSS variables in the content
  if (content !== undefined) {
    let processedContent = content;

    entries.forEach(([variable, value]) => {
      const regex = new RegExp(
        `var\\(${variable.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`,
        "g"
      );
      processedContent = processedContent.replace(regex, value);
    });

    return processedContent;
  }

  // If no content provided, generate CSS variables string
  return Object.keys(cssVariables).length > 0
    ? `:root {\n${Object.entries(cssVariables)
        .map(([key, value]) => `  ${key}: ${value};`)
        .join("\n")}\n}\n`
    : "";
};

/**
 * Formats numbers in German/European format (1.000,00)
 * @param value - The number to format (string or number)
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted number string
 */
export const formatAmount = (value: string | number, decimals: number = 2): string => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  
  if (isNaN(num)) {
    return '0,00';
  }

  return new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
};