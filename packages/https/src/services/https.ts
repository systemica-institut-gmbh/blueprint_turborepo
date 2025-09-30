import { defaultRetry, defaultValidateStatus } from "../configs/defaults";
import type {
  Auth,
  HttpsConfig,
  Instance,
  Method,
  ReqInterceptor,
  RequestConfig,
  ResFulfilled,
  ResRejected,
  Response as HttpsResponse,
  HttpsError,
} from "../interfaces/https";
import { isHttpsError } from "../interfaces/https";
import { serializeParams } from "../utils/qs";
import { computeBackoff, sleep } from "../utils/backoff";
import { mergeAbortSignals } from "../utils/merge-signal";

type InterceptorEntry<T> = {
  id: number;
  fn: T | null;
  err?: ResRejected | null;
};

function isAbsoluteUrl(url: string): boolean {
  return /^([a-z][a-z\d+.-]*:)?\/\//i.test(url);
}

function joinBase(base: string, path: string): string {
  if (!base) return path;
  if (isAbsoluteUrl(path)) return path;
  const slash = base.endsWith("/") || path.startsWith("/") ? "" : "/";
  const cleaned =
    base.endsWith("/") && path.startsWith("/") ? path.slice(1) : path;
  return `${base}${slash}${cleaned}`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === "[object Object]";
}

function toHttpsError(
  e: unknown,
  cfg: RequestConfig,
  resp?: HttpsResponse,
): HttpsError {
  const maybeMsg = (e as { message?: unknown })?.message;
  const msg = typeof maybeMsg === "string" ? maybeMsg : "Request failed";
  const err = new Error(msg) as HttpsError;
  err.isHttpsError = true;
  err.status = resp?.status;
  err.config = cfg;
  err.response = resp;
  try {
    const id =
      resp?.headers?.get("x-request-id") ||
      resp?.headers?.get("x-correlation-id");
    if (id) err.requestId = id;
  } catch {
    // ignore
  }
  return err;
}

function applyAuth(
  headers: Record<string, string>,
  auth?: Auth,
): Record<string, string> {
  if (!auth || auth.type === "none") return headers;
  if (auth.type === "apiKey") return { ...headers, [auth.header]: auth.value };
  if (auth.type === "bearer")
    return { ...headers, Authorization: `Bearer ${auth.token}` };
  return headers;
}

function shouldAddIdempotency(method?: Method): boolean {
  return (
    method === "POST" ||
    method === "PUT" ||
    method === "PATCH" ||
    method === "DELETE"
  );
}

function buildUrl(cfg: RequestConfig): string {
  const base = cfg.baseURL ?? "";
  const full = isAbsoluteUrl(cfg.url) ? cfg.url : joinBase(base, cfg.url);
  const paramsSer = cfg.paramsSerializer ?? serializeParams;
  if (cfg.params && Object.keys(cfg.params).length > 0) {
    const qs = paramsSer(cfg.params);
    if (qs) return full.includes("?") ? `${full}&${qs}` : `${full}?${qs}`;
  }
  return full;
}

function normalizeBodyAndHeaders(
  data: unknown,
  headers: Record<string, string>,
): BodyInit | undefined {
  if (data === undefined || data === null) return undefined;
  const contentType = Object.keys(headers).find(
    (k) => k.toLowerCase() === "content-type",
  );
  const hasContentType = Boolean(contentType);

  if (
    (typeof Blob !== "undefined" && data instanceof Blob) ||
    (typeof FormData !== "undefined" && data instanceof FormData) ||
    (typeof URLSearchParams !== "undefined" &&
      data instanceof URLSearchParams) ||
    (typeof ReadableStream !== "undefined" && data instanceof ReadableStream) ||
    data instanceof ArrayBuffer ||
    data instanceof Uint8Array
  ) {
    return data as BodyInit;
  }

  if (isPlainObject(data)) {
    if (!hasContentType) headers["Content-Type"] = "application/json";
    return JSON.stringify(data);
  }

  // fallback
  return data as BodyInit;
}

function parseData(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function createInterceptors<T>(initial: Array<InterceptorEntry<T>> = []) {
  let idSeq = 0;
  const list: Array<InterceptorEntry<T>> = [...initial];
  return {
    use(fn: T, err?: ResRejected): number {
      const id = ++idSeq;
      list.push({ id, fn, err: err ?? null });
      return id;
    },
    eject(id: number): void {
      const idx = list.findIndex((x) => x.id === id);
      if (idx >= 0) list[idx]!.fn = null;
    },
    getAll(): Array<InterceptorEntry<T>> {
      return list.filter((x) => x.fn) as Array<InterceptorEntry<T>>;
    },
  };
}

async function runRequestInterceptors(
  cfg: RequestConfig,
  entries: Array<InterceptorEntry<ReqInterceptor>>,
): Promise<RequestConfig> {
  let current = cfg;
  for (const it of entries) {
    if (!it.fn) continue;
    current = await it.fn(current);
  }
  return current;
}

async function runResponseFulfilled<T>(
  res: HttpsResponse<T>,
  entries: Array<InterceptorEntry<ResFulfilled>>,
): Promise<HttpsResponse<T>> {
  let current = res;
  for (const it of entries) {
    if (!it.fn) continue;
    current = (await (it.fn as ResFulfilled)(current)) as HttpsResponse<T>;
  }
  return current;
}

async function runResponseRejected(
  err: unknown,
  entries: Array<InterceptorEntry<ResFulfilled>>,
): Promise<never> {
  let currentErr: unknown = err;
  for (const it of entries) {
    const onErr = it.err;
    if (!onErr) continue;
    try {
      const maybe = await onErr(currentErr);
      // If an error interceptor returns a value, rethrow it to continue chain semantics
      currentErr = maybe;
    } catch (e) {
      currentErr = e;
    }
  }
  throw currentErr;
}

export function createHttps(defaults: HttpsConfig = {}): Instance {
  const requestInterceptors = createInterceptors<ReqInterceptor>();
  const responseInterceptors = createInterceptors<ResFulfilled>();
  let instance: Instance; // assigned after requestFn is defined

  function requestFn<T = unknown>(
    config: RequestConfig & { raw?: false },
  ): Promise<HttpsResponse<T>>;
  function requestFn(
    config: RequestConfig & { raw: true },
  ): Promise<globalThis.Response>;
  async function requestFn(
    cfg: RequestConfig,
  ): Promise<globalThis.Response | HttpsResponse<unknown>> {
    const mergedDefaults: HttpsConfig = {
      headers: {},
      validateStatus: defaultValidateStatus,
      retry: defaultRetry,
      ...instance.defaults,
    };
    const merged: RequestConfig = {
      ...mergedDefaults,
      ...cfg,
      headers: { ...(mergedDefaults.headers ?? {}), ...(cfg.headers ?? {}) },
    };

    // Run request interceptors
    const intercepted = await runRequestInterceptors(
      merged,
      requestInterceptors.getAll(),
    );

    // Prepare URL
    const url = buildUrl(intercepted);

    // Headers/auth/idempotency
    let headers: Record<string, string> = { ...(intercepted.headers ?? {}) };
    headers = applyAuth(headers, intercepted.auth);
    if (intercepted.idempotency && shouldAddIdempotency(intercepted.method)) {
      const { header, makeKey } = intercepted.idempotency;
      if (!headers[header]) headers[header] = makeKey();
    }

    // Body
    const body = normalizeBodyAndHeaders(intercepted.data, headers);

    // Abort and timeout
    const controller = new AbortController();
    const cleanup = mergeAbortSignals(intercepted.signal, controller);
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    if (intercepted.timeout) {
      timeoutId = setTimeout(
        () =>
          controller.abort(new DOMException("TimeoutError", "TimeoutError")),
        intercepted.timeout,
      );
    }

    const doFetch = async (): Promise<globalThis.Response> => {
      try {
        const res = await fetch(url, {
          method: intercepted.method ?? "GET",
          headers,
          body,
          signal: controller.signal,
        });
        return res;
      } finally {
        cleanup();
        if (timeoutId) clearTimeout(timeoutId);
      }
    };

    // Retry loop
    const retryCfg = intercepted.retry ?? defaultRetry;
    const validate = intercepted.validateStatus ?? defaultValidateStatus;
    let attempt = 0;
    let lastError: unknown;

    while (attempt < (retryCfg.retries || 0) + 1) {
      attempt++;
      let rawRes: globalThis.Response | undefined;
      try {
        rawRes = await doFetch();

        if (intercepted.raw) {
          if (!rawRes.ok && !validate(rawRes.status)) {
            // Normalize and throw to flow through error interceptors
            const err = toHttpsError(
              new Error("HTTP error"),
              intercepted,
              undefined,
            );
            err.status = rawRes.status;
            // Attach minimal response so error interceptors can inspect
            const respForErr: HttpsResponse<unknown> = {
              status: rawRes.status,
              headers: rawRes.headers,
              data: undefined,
              url,
              config: intercepted,
            };
            err.response = respForErr;
            throw err;
          }
          return rawRes; // raw streaming mode
        }

        const text = await rawRes.text();
        const shaped: HttpsResponse<unknown> = {
          status: rawRes.status,
          headers: rawRes.headers,
          data: parseData(text),
          url,
          config: intercepted,
        };

        if (!validate(rawRes.status)) {
          const err = toHttpsError(
            new Error("HTTP error"),
            intercepted,
            shaped,
          );
          // Retry on configured codes
          const retryable = (
            retryCfg.retryOnHTTP ?? defaultRetry.retryOnHTTP
          )?.includes(rawRes.status);
          if (retryable && attempt <= (retryCfg.retries || 0)) {
            const wait = computeBackoff(
              attempt,
              retryCfg.baseDelayMs,
              retryCfg.maxDelayMs,
            );
            await sleep(wait);
            continue;
          }
          // Not retrying: throw to error interceptors
          throw err;
        }

        // Success: run response interceptors
        const final = await runResponseFulfilled(
          shaped,
          responseInterceptors.getAll(),
        );
        return final;
      } catch (e) {
        lastError = e;
        // Network error or aborted
        const httpErr = isHttpsError(e)
          ? (e as HttpsError)
          : toHttpsError(e, intercepted);
        const status = (httpErr as HttpsError).status;
        const shouldRetry =
          status == null ||
          (retryCfg.retryOnHTTP ?? defaultRetry.retryOnHTTP)?.includes(status);
        if (shouldRetry && attempt <= (retryCfg.retries || 0)) {
          const wait = computeBackoff(
            attempt,
            retryCfg.baseDelayMs,
            retryCfg.maxDelayMs,
          );
          await sleep(wait);
          continue;
        }
        // Run error interceptors chain (always throws)
        await runResponseRejected(httpErr, responseInterceptors.getAll());
        throw httpErr;
      }
    }

    // Exhausted
    throw lastError;
  }

  instance = {
    defaults: { ...defaults },
    interceptors: {
      request: {
        use: (fn: ReqInterceptor) => requestInterceptors.use(fn),
        eject: (id: number) => requestInterceptors.eject(id),
      },
      response: {
        use: (onOk: ResFulfilled, onErr?: ResRejected) =>
          responseInterceptors.use(onOk, onErr),
        eject: (id: number) => responseInterceptors.eject(id),
      },
    },
    request: requestFn as Instance["request"],
    get<T = unknown>(url: string, cfg?: Omit<RequestConfig, "url" | "method">) {
      return requestFn<T>({ ...(cfg || {}), url, method: "GET", raw: false });
    },
    delete<T = unknown>(
      url: string,
      cfg?: Omit<RequestConfig, "url" | "method">,
    ) {
      return requestFn<T>({
        ...(cfg || {}),
        url,
        method: "DELETE",
        raw: false,
      });
    },
    head<T = unknown>(
      url: string,
      cfg?: Omit<RequestConfig, "url" | "method">,
    ) {
      return requestFn<T>({ ...(cfg || {}), url, method: "HEAD", raw: false });
    },
    options<T = unknown>(
      url: string,
      cfg?: Omit<RequestConfig, "url" | "method">,
    ) {
      return requestFn<T>({
        ...(cfg || {}),
        url,
        method: "OPTIONS",
        raw: false,
      });
    },
    post<T = unknown>(
      url: string,
      data?: unknown,
      cfg?: Omit<RequestConfig, "url" | "method" | "data">,
    ) {
      return requestFn<T>({
        ...(cfg || {}),
        url,
        method: "POST",
        data,
        raw: false,
      });
    },
    put<T = unknown>(
      url: string,
      data?: unknown,
      cfg?: Omit<RequestConfig, "url" | "method" | "data">,
    ) {
      return requestFn<T>({
        ...(cfg || {}),
        url,
        method: "PUT",
        data,
        raw: false,
      });
    },
    patch<T = unknown>(
      url: string,
      data?: unknown,
      cfg?: Omit<RequestConfig, "url" | "method" | "data">,
    ) {
      return requestFn<T>({
        ...(cfg || {}),
        url,
        method: "PATCH",
        data,
        raw: false,
      });
    },
  };

  return instance;
}
