import type { CacheConfig } from '../types';

interface CacheEntry<T> {
  value: T;
  timestamp: number;
  ttl: number;
}

export class SEOCache {
  private static instance: SEOCache;
  private cache: Map<string, CacheEntry<any>>;
  private readonly DEFAULT_TTL = 1000 * 60 * 60; // 1 hour

  private constructor() {
    this.cache = new Map();
  }

  public static getInstance(): SEOCache {
    if (!SEOCache.instance) {
      SEOCache.instance = new SEOCache();
    }
    return SEOCache.instance;
  }

  public set<T>(key: string, value: T, ttl: number = this.DEFAULT_TTL): void {
    this.cache.set(key, {
      value,
      timestamp: Date.now(),
      ttl,
    });
  }

  public get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    const now = Date.now();
    const isExpired = now - entry.timestamp > entry.ttl;

    if (isExpired) {
      this.cache.delete(key);
      return null;
    }

    return entry.value as T;
  }

  public has(key: string): boolean {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return false;
    }

    const now = Date.now();
    const isExpired = now - entry.timestamp > entry.ttl;

    if (isExpired) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  public delete(key: string): boolean {
    return this.cache.delete(key);
  }

  public clear(): void {
    this.cache.clear();
  }

  public size(): number {
    // Clean expired entries first
    this.cleanExpired();
    return this.cache.size;
  }

  public keys(): string[] {
    this.cleanExpired();
    return Array.from(this.cache.keys());
  }

  private cleanExpired(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => this.cache.delete(key));
  }

  // Memoization helper
  public memoize<TArgs extends any[], TReturn>(
    fn: (...args: TArgs) => TReturn,
    keyGenerator: (...args: TArgs) => string,
    ttl: number = this.DEFAULT_TTL
  ) {
    return (...args: TArgs): TReturn => {
      const key = keyGenerator(...args);
      const cached = this.get<TReturn>(key);

      if (cached !== null) {
        return cached;
      }

      const result = fn(...args);
      this.set(key, result, ttl);
      return result;
    };
  }

  // Async memoization helper
  public memoizeAsync<TArgs extends any[], TReturn>(
    fn: (...args: TArgs) => Promise<TReturn>,
    keyGenerator: (...args: TArgs) => string,
    ttl: number = this.DEFAULT_TTL
  ) {
    return async (...args: TArgs): Promise<TReturn> => {
      const key = keyGenerator(...args);
      const cached = this.get<TReturn>(key);

      if (cached !== null) {
        return cached;
      }

      const result = await fn(...args);
      this.set(key, result, ttl);
      return result;
    };
  }
}

export function generateCacheHeaders(config: CacheConfig): string {
  const parts: string[] = ['public'];

  if (config.maxAge) {
    parts.push(`max-age=${config.maxAge}`);
  }

  if (config.sMaxAge) {
    parts.push(`s-maxage=${config.sMaxAge}`);
  }

  if (config.staleWhileRevalidate) {
    parts.push(`stale-while-revalidate=${config.staleWhileRevalidate}`);
  }

  if (config.immutable) {
    parts.push('immutable');
  }

  return parts.join(', ');
}

export const cacheInstance = SEOCache.getInstance();