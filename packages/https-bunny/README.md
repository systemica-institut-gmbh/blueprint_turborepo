# @repo/https-bunny

BunnyCDN Edge Storage provider client built on `@repo/https` (native fetch).
Exposes a thin wrapper around the storage API (GET/PUT/DELETE/list) for use in
higher-level services such as `@repo/file-storage`.

## Highlights

- **BunnyCDN integration** using the Storage API (`AccessKey` header) with
  trailing-slash-safe directory handling
- **Provider client** with native methods (`getObject`, `putObject`,
  `deleteObject`, `list`, `headObject`)
- **Bun-first** runtime and tests
- **Automatic retries** handled by `@repo/https`
- **Idempotent delete** (treats 200/204/404 as success)
- **Composable design**: shared Bunny helpers live in `clients/base.ts`, while
  feature areas (currently storage) keep their own modules for clarity

## Package Structure

```
src/
├── clients/
│   └── storage/
│       └── bunny.ts     # Storage API client built from the shared context
├── processors/
│   ├── deleteObject.ts  # Ready-made delete flow with idempotent handling
│   ├── getObject.ts     # Ready-made get flow with validation
│   └── putObject.ts     # Ready-made put flow with checksum/content-type helpers
├── schemas/
│   └── storage.ts       # Zod schemas powering processor inputs
└── index.ts             # Public surface (client + processors + types)
```

- Keep everything Bunny-specific inside this package so other modules (e.g.
  `@repo/file-storage`) consume a focused API.
- Processors expose ready-made flows (get/put/delete) so consumers stay on a
  narrow, well-tested surface without touching provider quirks.
- Use `mapBunnyError` and the `Bunny*Error` classes to translate transport
  failures into domain-specific errors.

## Environment Variables

```env
# Required
BUNNY_STORAGE_ZONE_NAME=your-storage-zone-name
BUNNY_STORAGE_ACCESS_TOKEN=your-bunnycdn-access-key
BUNNY_PULL_ZONE_URL=https://your-pull-zone.example.com

# Optional (defaults shown)
BUNNY_STORAGE_REGION=""                  # e.g. "ny", "la", "sg"; empty => DE
BUNNY_STORAGE_BASE_HOSTNAME=storage.bunnycdn.com
```

If any required env is missing, helpers throw with a descriptive error.

## API

### Factory

```ts
import { createStorageClient } from "@repo/https-bunny";

const bunny = createStorageClient();
```

You can override configuration:

```ts
const bunny = createStorageClient({
  baseUrl: "https://uk.storage.bunnycdn.com",
  apiKey: process.env.BUNNY_API_KEY!,
  zone: "my-zone",
});
```

You can also provide a preconfigured `http` instance. When `http` is supplied,
environment variables are not consulted:

```ts
const customHttp = createHttps({
  baseURL: "https://storage.bunnycdn.com/my-zone/",
  headers: { AccessKey: "secret" },
});

const bunny = createStorageClient({ http: customHttp });
```

### Methods

- `getObject(key, requestConfig?)` → `Promise<Response>`
- `headObject(key, requestConfig?)` → `Promise<Response>` (falls back gracefully
  if Bunny doesn’t support HEAD)
- `putObject(key, body, requestConfig?)` → `Promise<Response>` (_expects 201_)
- `deleteObject(key, requestConfig?)` → `Promise<Response>` (_200/204/404
  treated as success_)
- `list(prefix, requestConfig?)` → `Promise<Response>` (fetch directory index;
  always includes trailing slash)

### Key Handling

`https-bunny` expects **raw, unencoded UTF-8 keys**. Provide zone-relative paths
using `/` as the delimiter:

- Leading/trailing slashes are stripped, repeated slashes collapse to a single
  delimiter, and dot-segments (`.` / `..`) are never resolved.
- Percent escapes are not allowed in the input. In particular, encoded slashes
  such as `%2F` are rejected to prevent cross-segment injection.
- Each path segment is normalized once: after trimming, any `%XX` escapes are
  decoded exactly one time (decode failures leave the original text intact), the
  segment is NFC-normalized, then re-encoded using strict RFC 3986 rules with
  uppercase hex escapes (`encodeURIComponent` plus `!'()*`).
- Trailing slashes only persist for directory-style operations (`list`); other
  methods treat keys as opaque objects.

Use the shared util from `@repo/file-storage` when normalizing user-facing
inputs to match these rules.

### Processors (strict surface)

```ts
import {
  createGetObjectProcessor,
  createPutObjectProcessor,
  createDeleteObjectProcessor,
} from "@repo/https-bunny";

const putObject = createPutObjectProcessor();
const getObject = createGetObjectProcessor();
const deleteObject = createDeleteObjectProcessor();

await putObject({
  key: "docs/report.pdf",
  body: fileData,
  contentType: "application/pdf",
});

const response = await getObject({ key: "docs/report.pdf" });
await deleteObject({ key: "docs/report.pdf" });
```

Processors validate inputs with Zod, enforce safe headers (e.g. Content-MD5),
and centralize retries/idempotency through the underlying storage client.

## Testing

Unit tests are shipped with the package and run entirely against fakes—no Bunny
credentials required:

```sh
bun test packages/https-bunny
```
