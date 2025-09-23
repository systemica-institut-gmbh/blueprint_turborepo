import type { CachedAsset } from "../interfaces";

export const calculateInvoiceTotal = (
  invoiceLineItems: Array<{ totalIncludingVat: string }>
): string => {
  if (!invoiceLineItems || !Array.isArray(invoiceLineItems)) {
    return "0.00";
  }

  const total = invoiceLineItems.reduce((sum, item) => {
    const lineTotal = parseFloat(item.totalIncludingVat) || 0;
    return sum + lineTotal;
  }, 0);

  return total.toFixed(2);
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

