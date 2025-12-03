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

### When to use (scenarios)

- **Load configuration and secrets**: `loadConfig`, `requireEnvStr/Num/Bool`,
  `optionalEnvStr/Num`
  - Prefer `loadConfig(__dirname, ...)` early in app startup; use `requireEnv*`
    to enforce presence/types.
- **Deterministic JSON for hashing/caching**: `stableStringify`
  - Use when you need stable key ordering for signatures, cache keys, or test
    snapshots.
- **Estimate payload/field sizes**: `getUtf8ByteLength`
  - Validate limits before sending over the wire or storing in DB.
- **In-memory caching and eviction**: `CacheManager`, `createCacheItem`,
  `removeExpiredCacheEntries`, `evictLeastRecentlyUsedEntries`
  - Add simple TTL/LRU caching where read-heavy paths need speedups without
    external stores.
- **Theme injection and template replacement**: `replaceCssVariables`
  - Generate `:root` blocks or replace `var(--name)` placeholders in HTML
    snippets.
- **Safe rendering of untrusted strings**: `escapeHtml`
  - Escape user-supplied content before injecting into HTML to prevent XSS.
- **Process-wide singleton initialization**: `createInitGuard`
  - Coordinate one-time async setup (DB clients, SDKs) with concurrency safety
    and explicit lifecycle.
- **Job/task identifiers**: `generateJobId`, `generateUniqueJobId`
  - Produce human-readable, time-based IDs or strictly unique IDs for
    scheduled/queue jobs.
- **Path safety within a root**: `validateAndResolvePath`
  - Guard against absolute paths and `..` traversal; resolve user input safely
    under a known root.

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
  // Init
  createInitGuard,
  type InitGuardHandle,
  type InitGuardOptions,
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
// Load from apps/demo/backend/.env.development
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

### Init

- `createInitGuard<TService>(options: InitGuardOptions<TService>): InitGuardHandle<TService>`
  - Ensures a single, shared instance of a costly async resource (DB client,
    SDK).
  - Deduplicates concurrent initialization calls (`init`/`warmup`) into one.
  - `onReady` runs after creation; `destroy` is called on `destroy()`.
  - `reset()` clears the instance without calling `destroy()`.
  - `isInitialized()`/`isInitializing()` reflect state; `peek()` returns
    instance or `null`.

Example:

```ts
import { createInitGuard } from "@repo/utils";

type Client = { close(): Promise<void> };

const clientGuard = createInitGuard<Client>({
  create: async () => {
    // e.g., connect DB or initialize 3rd‑party SDK
    const client = await makeClient();
    return client;
  },
  onReady: async (client) => {
    // optional warmup checks
    await clientHealthcheck(client);
  },
  destroy: async (client) => {
    await client.close();
  },
});

// App bootstrap
await clientGuard.warmup(); // safe to call many times; only initializes once

// Later usage
const client = await clientGuard.init();

// Shutdown
await clientGuard.destroy();
```

When to use:

- You have an expensive async init that must only run once per process.
- You need concurrency safety: multiple callers may try to initialize
  simultaneously.
- You want explicit lifecycle control (warmup/reset/destroy) for clean
  startup/shutdown.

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
