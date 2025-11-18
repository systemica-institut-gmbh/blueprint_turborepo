import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import {
  createCacheItem,
  updateCacheItemAccessTime,
  removeExpiredCacheEntries,
  evictLeastRecentlyUsedEntries,
  CacheManager,
  type CachedItem,
} from "../../src";

const ORIGINAL_NOW = Date.now;
let nowMs = 0;
const setNow = (ms: number) => {
  nowMs = ms;
  Date.now = () => nowMs;
};
const restoreNow = () => {
  Date.now = ORIGINAL_NOW;
};

describe("cache helpers", () => {
  beforeEach(() => {
    setNow(1_000);
  });
  afterEach(() => {
    restoreNow();
  });

  it("createCacheItem sets timestamps and expiresAt correctly", () => {
    const item = createCacheItem("x", 500);
    expect(item.createdAt).toBe(1000);
    expect(item.lastAccessed).toBe(1000);
    expect(item.expiresAt).toBe(1500);
  });

  it("updateCacheItemAccessTime updates lastAccessed", () => {
    const item = createCacheItem("x", 1000);
    setNow(2_000);
    const updated = updateCacheItemAccessTime(item);
    expect(updated.lastAccessed).toBe(2000);
    expect(updated.createdAt).toBe(1000);
  });

  it("removeExpiredCacheEntries removes items based on expiresAt", () => {
    const map = new Map<string, CachedItem<string>>();
    const fresh = createCacheItem("fresh", 1000); // expires at 2000
    const old = createCacheItem("old", 500); // expires at 1500
    map.set("fresh", fresh);
    map.set("old", old);
    setNow(1_600);
    removeExpiredCacheEntries(map); // uses expiresAt
    expect(map.has("old")).toBe(false);
    expect(map.has("fresh")).toBe(true);
  });

  it("removeExpiredCacheEntries with ttlMs uses createdAt/ttl", () => {
    const map = new Map<string, CachedItem<string>>();
    const a = createCacheItem("a", 10_000);
    const b = createCacheItem("b", 10_000);
    map.set("a", a);
    map.set("b", b);
    setNow(11_001);
    removeExpiredCacheEntries(map, 10_000);
    expect(map.size).toBe(0);
  });

  it("evictLeastRecentlyUsedEntries removes least recently accessed when at capacity", () => {
    const map = new Map<string, CachedItem<string>>();
    const first = createCacheItem("first", 10_000);
    const second = createCacheItem("second", 10_000);
    // Make first older access time
    const olderFirst = { ...first, lastAccessed: first.lastAccessed - 100 };
    map.set("a", olderFirst);
    map.set("b", second);
    evictLeastRecentlyUsedEntries(map, 2);
    // size === maxSize, eviction happens (keeps most recently used)
    expect(map.size).toBe(1);
    expect(map.has("b")).toBe(true);
  });
});

describe("CacheManager", () => {
  beforeEach(() => setNow(1_000));
  afterEach(() => restoreNow());

  it("set/get/has/delete/clear work and respect expiration", () => {
    const cache = new CacheManager<string>(10, 500);
    cache.set("k1", "v1");
    expect(cache.has("k1")).toBe(true);
    expect(cache.get("k1")).toBe("v1");
    setNow(1_600); // expired
    expect(cache.has("k1")).toBe(false);
    expect(cache.get("k1")).toBeUndefined();
    cache.set("k2", "v2");
    expect(cache.delete("k2")).toBe(true);
    expect(cache.has("k2")).toBe(false);
    cache.set("k3", "v3");
    cache.clear();
    expect(cache.size).toBe(0);
  });

  it("evicts least recently used when exceeding maxSize", () => {
    const cache = new CacheManager<string>(2, 10_000);
    cache.set("a", "A");
    setNow(1_100);
    cache.set("b", "B");
    // Access a to make it most recently used
    setNow(1_110);
    expect(cache.get("a")).toBe("A");
    // Insert c -> should evict least recently used (b)
    setNow(1_200);
    cache.set("c", "C");
    expect(cache.has("a")).toBe(true);
    expect(cache.has("b")).toBe(false);
    expect(cache.has("c")).toBe(true);
  });

  it("cleanup removes expired entries and getStats provides info", () => {
    const cache = new CacheManager<string>(5, 200);
    cache.set("x", "X");
    cache.set("y", "Y");
    setNow(1_300); // expired both
    cache.cleanup();
    const stats = cache.getStats();
    expect(stats.size).toBe(0);
    expect(stats.maxSize).toBe(5);
    expect(stats.expiredCount).toBe(0); // cleanup removed them
    expect(typeof stats.averageAge).toBe("number");
  });
});


