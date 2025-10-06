# @repo/https

Fetch-native HTTP client for Bun and modern browsers. Ky-inspired DX with
Axios-like instances and interceptors. Zero runtime deps.

### Basic

```ts
import { createHttps } from "@repo/https";

const http = createHttps({ baseURL: "/api", timeout: 30_000 });
const { data } = await http.get("/ping");
```

Array payloads are serialized to JSON automatically:

```ts
await http.post("/items", [1, 2, { a: true }]);
```

### Interceptors

```ts
import { createHttps, isHttpsError } from "@repo/https";

const http = createHttps();
http.interceptors.request.use((cfg) => {
  cfg.headers = { ...cfg.headers, "X-Trace": "abc" };
  return cfg;
});
http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (isHttpsError(err) && err.status === 401) {
      /* refresh */
    }
    throw err;
  },
);

// Helpers like ok/jsonSafe/textSafe/assertOk are always present,
// even if you return a cloned response from an interceptor.
http.interceptors.response.use((res) => ({ ...res }));
const { ok, jsonSafe } = await http.get("/ping");
if (ok) {
  const data = await jsonSafe<{ pong: boolean }>();
}
```

### Retries & timeout

```ts
const http = createHttps({
  retry: { retries: 4, baseDelayMs: 200 },
  timeout: 10_000,
});
```

### Streaming (browser or Bun)

```ts
const res = await http.request({ url: "/large", method: "GET", raw: true });
const reader = res.body!.getReader();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  // process chunk
}
```

### Idempotency

```ts
const http = createHttps({
  idempotency: {
    header: "Idempotency-Key",
    makeKey: () => crypto.randomUUID(),
  },
});
await http.post("/jobs", { payload: 123 });
```

### Errors

```ts
import { createHttps, isHttpsError } from "@repo/https";

const http = createHttps();
try {
  await http.get("/protected");
} catch (e) {
  if (isHttpsError(e)) {
    console.log(e.status, e.requestId, e.config.url);
    // e.response?.data may be parsed JSON or text depending on content-type
  }
}
```

Notes:

- Errors include: `status?`, `requestId?` (from `x-request-id` or
  `x-correlation-id`), `config`, optional `response`.
- Bun sometimes surfaces network failures with status `0`; anything below `100`
  is normalized to `undefined` (`isHttpsError(e).status` will be absent).
- Customize success criteria via `validateStatus`.
- Error interceptors can RECOVER by returning either a shaped
  `{ status, headers, data, url, config }` or a native `Response` (useful for
  `raw: true`).

### Raw mode and interceptors

- When `raw: true`, success response interceptors are skipped to avoid consuming
  the stream. Error interceptors still run and may recover by returning a native
  `Response`.

### Auth and credentials

```ts
const http = createHttps({
  auth: { type: "bearer", token: "abc" },
  credentials: "include", // passed to fetch for browser cookies
});

// Per request override or disable
await http.get("/me", { auth: { type: "none" } });
```

Auth precedence: `auth` will set the `Authorization` (or API key) header after
merging headers. Provide `auth: { type: "none" }` to fully disable
instance-level auth for a call.
