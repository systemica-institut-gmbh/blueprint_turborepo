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
 * Evicts expired entries and implements LRU eviction if cache is full
 * @param cache - The cache map to clean
 * @param maxSize - Maximum cache size
 * @param ttlMs - TTL in milliseconds
 */
export const evictCache = (
  cache: Map<string, CachedAsset>,
  maxSize: number,
  ttlMs: number
): void => {
  // First, remove expired entries
  for (const [key, cachedAsset] of cache.entries()) {
    if (isExpired(cachedAsset, ttlMs)) {
      cache.delete(key);
    }
  }

  // If still over limit, remove least recently used entries
  if (cache.size >= maxSize) {
    const entries = Array.from(cache.entries());
    // Sort by lastAccessed time (oldest first)
    entries.sort((a, b) => a[1].lastAccessed - b[1].lastAccessed);

    // Remove oldest entries until under limit
    const toRemove = entries.slice(0, cache.size - maxSize + 1);
    toRemove.forEach(([key]) => cache.delete(key));
  }
};
