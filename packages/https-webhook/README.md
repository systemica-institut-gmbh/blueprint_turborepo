# @repo/https-webhook

Incoming webhook utilities for FileAPI/Bunny completion callbacks. Provides:

- HMAC signature verification helpers
- Timestamp replay checks + idempotency storage interface
- Bun/Fetch-compatible handler & route builders (`createWebhookHandler`,
  `createWebhookRoute`)
- Shared types for payload contract
- IP helper utilities (`normalizeIpLiteral`, `isRestrictedIp`) for applying
  consistent network filtering in downstream packages

## Usage

```ts
import { createWebhookHandler } from "@repo/https-webhook";

const handler = createWebhookHandler({
  secret: process.env.WEBHOOK_SECRET!,
  onEvent: async (payload) => {
    // update domain state, schedule async jobs, etc.
  },
  // Optional: tune in-memory idempotency cache (defaults shown)
  idempotencyTtlSeconds: 60 * 60,
  idempotencyCacheMaxEntries: 10_000,
  idempotencyCacheSweepMs: 30_000,
  // Optional: use your own reservation flow to prevent concurrent
  // deliveries. Both callbacks must be provided together.
  reserveDuplicate: async (id, ttlSeconds) =>
    redis.set(id, "processing", { PX: ttlSeconds * 1000, NX: true })
      ? { duplicate: false }
      : { duplicate: true },
  releaseDuplicate: async (id) => {
    await redis.del(id);
  },
  logger: {
    onSuccess: ({ duplicate, ttlSecondsRemaining }) => {
      if (duplicate) {
        console.info("Replay skipped", { ttlSecondsRemaining });
      }
    },
    onError: ({ reason, error }) => {
      console.error("Webhook failed", { reason, error });
    },
  },
});

export default handler;
```

### Idempotency cache

- Each payload's `idempotency_key` is cached with a TTL
  (`idempotencyTtlSeconds`, default 1 hour).
- Expired entries are lazily purged and a background sweep is triggered every
  `idempotencyCacheSweepMs` (default 30s).
- When the cache grows beyond `idempotencyCacheMaxEntries` (default 10k), the
  oldest entries are evicted to keep memory bounded.
- Provide your own `checkDuplicate` / `markDuplicate` to back the dedupe logic
  with Redis, Bun KV, etc., if you need multi-process or longer retention.
- `checkDuplicate` may return a boolean or `{ duplicate, ttlMsRemaining }` to
  surface cache state in logs.
- To close the race window between deliveries, you can pass `reserveDuplicate`
  and `releaseDuplicate` to implement a reservation/lease before the handler
  runs. The built-in `Map` tracker uses this flow by default; custom backends
  must provide both callbacks together.
- `onEvent` exceptions emit `logger.onError` with reason "handler-error" and
  return a 500 response.

## Testing

```bash
bun test packages/https-webhook
```
