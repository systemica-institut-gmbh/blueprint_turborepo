# @repo/https-webhook

Incoming webhook utilities for completion callbacks. Provides:

- HMAC signature verification helpers
- Timestamp replay checks + idempotency storage interface
- Bun/Fetch-compatible handler & route builders (`createWebhookHandler`,
  `createWebhookRoute`)
- Shared types for payload contract
- IP helper utilities (`normalizeIpLiteral`, `isRestrictedIp`) for applying
  consistent network filtering in downstream packages

## Usage

```ts
import { createWebhookHandler, verifySignature } from "@repo/https-webhook";
import { z } from "zod";

const payloadSchema = z.object({
  id: z.string(),
  status: z.enum(["queued", "completed", "failed"]),
  idempotency_key: z.string().min(1),
});

type Payload = z.infer<typeof payloadSchema>;

const handler = createWebhookHandler<Payload>({
  secret: process.env.WEBHOOK_SECRET!,
  payloadParser: (body) => payloadSchema.parse(JSON.parse(body)),
  getIdempotencyKey: (payload) => payload.idempotency_key,
  signatureHeader: "x-provider-signature", // defaults to "x-webhook-signature"
  timestampHeader: "x-provider-timestamp", // defaults to "x-webhook-timestamp"
  verifySignature: ({ secret, payload, signature, timestamp }) =>
    verifySignature({ secret, payload, signature, timestamp }), // defaults to built-in HMAC helper
  dedupePolicy: {
    windowMs: 60 * 60 * 1000,
    onDuplicate: async ({ ttlMsRemaining }) => {
      console.info("Duplicate delivery skipped", {
        ttlSecondsRemaining: ttlMsRemaining
          ? Math.round(ttlMsRemaining / 1000)
          : undefined,
      });
      return "drop";
    },
  },
  onEvent: async (payload) => {
    // update domain state, schedule async jobs, etc.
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

## Environment

The helper expects you to provide a signing secret:

```env
WEBHOOK_SECRET=shared-webhook-signing-secret
```

Other options (`allowedIps`, `trustedForwardedHeaders`, etc.) are passed
explicitly when constructing the handler.

### Idempotency cache

- Each payload's `idempotency_key` is cached with a TTL
  (`idempotencyTtlSeconds`, default 1 hour).
- Expired entries are lazily purged and a background sweep is triggered every
  `idempotencyCacheSweepMs` (default 30s).
- When the cache grows beyond `idempotencyCacheMaxEntries` (default 10k), the
  oldest entries are evicted to keep memory bounded.
- Provide your own `duplicateStore` that implements `checkAndMark` to back the
  dedupe logic with Redis, Bun KV, etc., if you need multi-process or longer
  retention.
- `checkAndMark` may return a boolean or `{ first, ttlMsRemaining }` to surface
  cache state in logs where `first` indicates whether the payload should be
  processed.
- A `duplicateStore` may also expose `release` (to clear reservations early) and
  `getStats` for observability.
- Customize dedupe behaviour with `dedupePolicy`:
  - Override `windowMs` to change retention per payload (defaults to
    `idempotencyTtlSeconds`).
  - Supply a `keyFn` to derive stable keys (defaults to the idempotency key,
    falling back to a SHA-256 of the raw body).
  - Provide an `onDuplicate` handler to log or reprocess duplicates
    (`"drop" | "log" | "reprocess"`).
- `onEvent` exceptions emit `logger.onError` with reason "handler-error" and
  return a 500 response.

### Delivery policy

- `createWebhookRoute` and `registerWebhookRoute` accept a `deliveryPolicy`
  describing how to treat downstream responses.
- Success defaults to any `2xx` status; the evaluator is configurable via
  `DeliveryPolicy.success`.
- `202 Accepted` responses are surfaced to `onSuccess` with `ackOnly: true` so
  callers can differentiate asynchronous processing.
- Retryable responses default to `408`, `409`, `425`, `429`, and all `5xx`, and
  can be overridden with `DeliveryPolicy.retryDecider`.
- Redirects are rejected by default. Enable following with
  `DeliveryPolicy.followRedirects` (supports hop limits and allowlists).
- Route helpers always return structured JSON detailing the upstream delivery
  outcome (`status`, `retryable`, `ackOnly`, `redirectHops`).

### Responses

Both `createWebhookRoute` and `registerWebhookRoute` return JSON responses that
summarize delivery outcomes:

```json
{
  "status": 200,
  "retryable": false,
  "ackOnly": false,
  "redirectHops": 0
}
```

- `status` – downstream handler status code.
- `retryable` – `true` when `deliveryPolicy.retryDecider` marks the response as
  retryable; response status is normalized to `503` so upstream infra can retry.
- `ackOnly` – `true` when downstream returned `202 Accepted`.
- `redirectHops` – number of redirects followed when
  `deliveryPolicy.followRedirects.enabled` is `true`.

### Testing

```bash
bun test packages/https-webhook
```
