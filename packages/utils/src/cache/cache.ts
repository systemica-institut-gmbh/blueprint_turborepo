/**
 * Generic cache interface for any type of cached data
 */
export interface CachedItem<T = unknown> {
  data: T;
  lastAccessed: number;
  createdAt: number;
  expiresAt: number;
}

/**
 * Checks if a cached item has expired based on TTL
 * @param cachedItem - The cached item to check
 * @param ttlMs - TTL in milliseconds
 * @returns true if expired, false otherwise
 */
export const isCacheItemExpired = <T>(
  cachedItem: CachedItem<T>,
  ttlMs: number,
): boolean => {
  return Date.now() - cachedItem.createdAt > ttlMs;
};

/**
 * Removes expired entries from the cache
 * @param cache - The cache map to clean
 * @param ttlMs - Optional TTL in milliseconds (uses expiresAt if not provided)
 */
export const removeExpiredCacheEntries = <T>(
  cache: Map<string, CachedItem<T>>,
  ttlMs?: number,
): void => {
  const now = Date.now();
  const expiredKeys: string[] = [];

  for (const [key, item] of cache.entries()) {
    const isItemExpired = ttlMs
      ? isCacheItemExpired(item, ttlMs)
      : now > item.expiresAt;

    if (isItemExpired) {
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
export const evictLeastRecentlyUsedEntries = <T>(
  cache: Map<string, CachedItem<T>>,
  maxSize: number,
): void => {
  if (cache.size < maxSize) {
    return;
  }

  // Find the least recently used entry
  let oldestKey: string | null = null;
  let oldestTime = Date.now();

  for (const [key, item] of cache.entries()) {
    if (item.lastAccessed < oldestTime) {
      oldestTime = item.lastAccessed;
      oldestKey = key;
    }
  }

  if (oldestKey) {
    cache.delete(oldestKey);
    console.info(`Evicted LRU cache entry: ${oldestKey}`);
  }
};

/**
 * Creates a new cached item with the provided data and TTL
 * @param data - The data to cache
 * @param ttlMs - TTL in milliseconds
 * @returns A new CachedItem instance
 */
export const createCacheItem = <T>(data: T, ttlMs: number): CachedItem<T> => {
  const now = Date.now();
  return {
    data,
    lastAccessed: now,
    createdAt: now,
    expiresAt: now + ttlMs,
  };
};

/**
 * Updates the last accessed time for a cached item
 * @param cachedItem - The cached item to update
 * @returns The updated cached item
 */
export const updateCacheItemAccessTime = <T>(
  cachedItem: CachedItem<T>,
): CachedItem<T> => {
  return {
    ...cachedItem,
    lastAccessed: Date.now(),
  };
};

/**
 * Cache management utility class for more advanced cache operations
 */
export class CacheManager<T> {
  private cache: Map<string, CachedItem<T>>;
  private maxSize: number;
  private defaultTtl: number;

  constructor(maxSize: number = 100, defaultTtl: number = 3600000) {
    // 1 hour default
    this.cache = new Map();
    this.maxSize = maxSize;
    this.defaultTtl = defaultTtl;
  }

  /**
   * Get an item from the cache
   * @param key - The cache key
   * @returns The cached item or undefined if not found/expired
   */
  get(key: string): T | undefined {
    const item = this.cache.get(key);
    if (!item) {
      return undefined;
    }

    // Check if expired
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return undefined;
    }

    // Update last accessed time
    this.cache.set(key, updateCacheItemAccessTime(item));

    return item.data;
  }

  /**
   * Set an item in the cache
   * @param key - The cache key
   * @param data - The data to cache
   * @param ttlMs - Optional TTL override
   */
  set(key: string, data: T, ttlMs?: number): void {
    // Evict LRU if at capacity
    evictLeastRecentlyUsedEntries(this.cache, this.maxSize);

    const item = createCacheItem(data, ttlMs || this.defaultTtl);
    this.cache.set(key, item);
  }

  /**
   * Check if a key exists in the cache and is not expired
   * @param key - The cache key
   * @returns true if exists and not expired
   */
  has(key: string): boolean {
    const item = this.cache.get(key);
    if (!item) {
      return false;
    }

    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  /**
   * Delete an item from the cache
   * @param key - The cache key
   * @returns true if the item was deleted
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  /**
   * Clear all items from the cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get the current cache size
   */
  get size(): number {
    return this.cache.size;
  }

  /**
   * Clean up expired entries
   */
  cleanup(): void {
    removeExpiredCacheEntries(this.cache);
  }

  /**
   * Get cache statistics
   */
  getStats() {
    const now = Date.now();
    let expiredCount = 0;
    let totalAge = 0;

    for (const item of this.cache.values()) {
      if (now > item.expiresAt) {
        expiredCount++;
      }
      totalAge += now - item.createdAt;
    }

    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      expiredCount,
      averageAge: this.cache.size > 0 ? totalAge / this.cache.size : 0,
    };
  }
}
