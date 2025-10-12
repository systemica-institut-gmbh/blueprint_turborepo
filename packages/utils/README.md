# @repo/utils

Small, shared utility library with a single public barrel. Import everything
from `@repo/utils`.

### Install / Build

#### To build

```bash
bunx turbo run build --filter=@repo/utils
```

#### To add to a consumer package `apps` or `packages` (package.json)

```json
{
  "dependencies": {
    "@repo/utils": "workspace:*"
  }
}
```

Then, just run `bun install` in the consumer package.

### Import

```ts
import {
  // Env
  loadConfig,
  // JSON
  stableStringify,
  // Cache
  CacheManager,
  createCacheItem,
  updateCacheItemAccessTime,
  removeExpiredCacheEntries,
  evictLeastRecentlyUsedEntries,
  type CachedItem,
  // CSS
  replaceCssVariables,
  // Filesystem
  validateAndResolvePath,
} from "@repo/utils";
```

## API

### Env

- `loadConfig(...pathSegments: string[]): void`
  - Loads `.env.${NODE_ENV}` from the resolved directory; expands values via
    `dotenv-expand`.

Example:

```ts
// Load from apps/sample/api/.env.development
loadConfig(__dirname, "..", "api");
```

### JSON

- `stableStringify(value: unknown): string` – deterministic object
  stringification (sorted keys).

### Cache

- `type CachedItem<T>` – shape for cached entries
- `createCacheItem<T>(data, ttlMs)` – create an entry
- `updateCacheItemAccessTime(item)` – touch/refresh lastAccessed
- `removeExpiredCacheEntries(map, ttlMs?)` – remove expired entries
- `evictLeastRecentlyUsedEntries(map, maxSize)` – LRU eviction
- `isCacheItemExpired(item, ttlMs)` – TTL check
- `class CacheManager<T>(maxSize = 100, defaultTtlMs = 3_600_000)`
  - Methods: `get`, `set`, `has`, `delete`, `clear`, `cleanup`, `getStats()`

Example:

```ts
const cache = new CacheManager<string>(50, 60_000);
cache.set("key", "value");
const val = cache.get("key");
```

### CSS

- `replaceCssVariables(vars: Record<string,string>, content?: string): string`
  - When `content` provided, replaces `var(--name)` occurrences
  - Without `content`, returns a `:root { --name: value; }` block

Example:

```ts
const css = replaceCssVariables({ "--primary": "#007bff" });
// :root {\n  --primary: #007bff;\n}\n
const html = replaceCssVariables(
  { "--primary": "#007bff" },
  '<div style="color: var(--primary)">',
);
// <div style="color: #007bff">
```

### Filesystem

- `validateAndResolvePath(filePath: string, rootDir: string): string`
  - Guards against absolute paths and parent traversal; resolves within
    `rootDir`.

Example:

```ts
const safePath = validateAndResolvePath("uploads/image.png", "/srv/app");
```

## Notes

- Single barrel: only `packages/utils/src/index.ts` acts as the public entry.
- No subdirectory index files; paths are compiled and re-exported via the
  barrel.
