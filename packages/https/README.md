@repo/https

Fetch-native HTTP client for Bun and modern browsers. Ky-inspired DX with
Axios-like instances and interceptors. Zero runtime deps.

### Basic

```ts
import { createHttps } from "@repo/https";

const http = createHttps({ baseURL: "/api", timeout: 30_000 });
const { data } = await http.get("/ping");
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
