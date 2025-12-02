/* eslint-disable @typescript-eslint/no-explicit-any */
import { defaultRetry, defaultValidateStatus } from "../configs/https";
import type {
  Auth,
  AuthManager,
  HttpsConfig,
  HttpsError,
  Instance,
  LoggerHooks,
  Method,
  ReqInterceptor,
  RequestConfig,
  ResFulfilled,
  Response as HttpsResponse,
  ResRejected,
  Retry,
} from "../interfaces/https";
import { isHttpsError } from "../interfaces/https";
import { computeBackoff, sleep } from "../utils/computeBackoff";
import { mergeAbortSignals } from "../utils/mergeAbortSignals";
import { serializeParams } from "../utils/serializeParams";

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

function normalizeStatus(status: number | undefined): number | undefined {
  if (typeof status !== "number") return undefined;
  if (!Number.isFinite(status)) return undefined;
  if (status < 100) return undefined;
  return status;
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
  err.status = normalizeStatus(resp?.status);
  err.config = cfg;
  err.response = resp;
  if (e && typeof e === "object" && "name" in (e as any)) {
    err.name = String((e as any).name ?? err.name);
  }
  if (err.cause === undefined) {
    try {
      (err as any).cause = e;
    } catch {
      // ignore
    }
  }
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

function applyAuth(headers: Headers, auth?: Auth): Headers {
  if (!auth || auth.type === "none") return headers;
  if (auth.type === "apiKey") {
    headers.set(auth.header, auth.value);
    return headers;
  }
  if (auth.type === "bearer") {
    headers.set("authorization", `Bearer ${auth.token}`);
    return headers;
  }
  return headers;
}

async function ensureAuth(
  headers: Headers,
  auth?: Auth,
  manager?: AuthManager,
  cache?: WeakMap<AuthManager, string>,
) {
  if (manager) {
    let token = cache?.get(manager);
    if (token == null) {
      token = await manager.getToken();
      cache?.set(manager, token);
    }
    const header = manager.header || "authorization";
    const scheme = manager.scheme ?? "Bearer";
    headers.set(header, scheme ? `${scheme} ${token}` : token);
    return;
  }
  applyAuth(headers, auth);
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
  headers: Headers,
): BodyInit | undefined {
  if (data === undefined || data === null) return undefined;
  const hasContentType = headers.has("content-type");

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

  if (Array.isArray(data)) {
    if (!hasContentType) headers.set("content-type", "application/json");
    return JSON.stringify(data);
  }

  if (isPlainObject(data)) {
    if (!hasContentType) headers.set("content-type", "application/json");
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

function isJsonContentType(headers: Headers): boolean {
  try {
    const ctype = headers.get("content-type") || "";
    return /application\/json|\+json/i.test(ctype);
  } catch {
    return false;
  }
}

function mergeHeaders(a?: HeadersInit, b?: HeadersInit): Headers {
  const h = new Headers(a || undefined);
  if (b) {
    const temp = new Headers(b);
    temp.forEach((value, key) => {
      h.set(key, value);
    });
  }
  return h;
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

function computeRetryWait(
  attempt: number,
  headers: Headers | undefined,
  retryCfg: Retry,
): number {
  let wait = computeBackoff(
    attempt,
    retryCfg.baseDelayMs,
    retryCfg.maxDelayMs,
    retryCfg.jitterRatio,
  );
  const retryAfter = headers?.get?.("retry-after");
  if (retryAfter) {
    const fromHeader = parseRetryAfter(retryAfter);
    if (fromHeader != null) {
      const capped = retryCfg.retryAfterCapMs
        ? Math.min(fromHeader, retryCfg.retryAfterCapMs)
        : fromHeader;
      wait = Math.max(wait, capped);
    }
  }
  return wait;
}

function parseRetryAfter(value: string): number | null {
  const seconds = Number(value);
  if (!Number.isNaN(seconds)) {
    return Math.max(0, Math.floor(seconds * 1000));
  }
  const date = Date.parse(value);
  if (!Number.isNaN(date)) {
    return Math.max(0, date - Date.now());
  }
  return null;
}

type EnhancedHttpsResponse<T> = HttpsResponse<T> & {
  ok: boolean;
  jsonSafe: <U = unknown>() => Promise<U>;
  textSafe: () => Promise<string>;
  assertOk: () => EnhancedHttpsResponse<T>;
};

function enhanceResponse<T>(res: HttpsResponse<T>): EnhancedHttpsResponse<T> {
  const jsonSafe = async <U = unknown>() => {
    if (typeof res.data === "string") {
      return parseData(res.data) as U;
    }
    if (res.data == null) return null as unknown as U;
    return res.data as unknown as U;
  };

  const textSafe = async () => {
    if (typeof res.data === "string") return res.data;
    if (res.data == null) return "";
    return JSON.stringify(res.data);
  };

  const assertOk = () => {
    if (!resOk(res.status)) {
      throw new Error(`HTTP ${res.status} ${res.url}`);
    }
    return enhanced;
  };

  const enhanced: EnhancedHttpsResponse<T> = Object.assign(res, {
    ok: resOk(res.status),
    jsonSafe,
    textSafe,
    assertOk,
  });

  return enhanced;
}

function ensureEnhancedResponse<T>(
  res: HttpsResponse<T>,
): EnhancedHttpsResponse<T> {
  if (
    res &&
    typeof (res as any).ok === "boolean" &&
    typeof (res as any).jsonSafe === "function" &&
    typeof (res as any).textSafe === "function" &&
    typeof (res as any).assertOk === "function"
  ) {
    return res as EnhancedHttpsResponse<T>;
  }
  return enhanceResponse(res);
}

function resOk(status: number): boolean {
  return status >= 200 && status < 300;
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
): Promise<EnhancedHttpsResponse<T>> {
  let current = ensureEnhancedResponse(res);
  for (const it of entries) {
    if (!it.fn) continue;
    const next = (await (it.fn as ResFulfilled)(current)) as HttpsResponse<T>;
    current = ensureEnhancedResponse(next);
  }
  return current;
}

async function runResponseRejected(
  err: unknown,
  entries: Array<InterceptorEntry<ResFulfilled>>,
): Promise<never | EnhancedHttpsResponse<unknown> | globalThis.Response> {
  let currentErr: unknown = err;
  for (const it of entries) {
    const onErr = it.err;
    if (!onErr) continue;
    try {
      const maybe = await onErr(currentErr);
      // Recovery: interceptor returns shaped response or native Response
      if (
        maybe &&
        typeof maybe === "object" &&
        "status" in (maybe as any) &&
        ("data" in (maybe as any) || maybe instanceof Response)
      ) {
        if (maybe instanceof Response) {
          return maybe;
        }
        return ensureEnhancedResponse(
          maybe as HttpsResponse<unknown>,
        ) as EnhancedHttpsResponse<unknown>;
      }
      if (maybe == null) {
        continue;
      }
      currentErr = maybe;
    } catch (e) {
      currentErr = e;
    }
  }
  throw currentErr as unknown;
}

export function createHttps(defaults: HttpsConfig = {}): Instance {
  const requestInterceptors = createInterceptors<ReqInterceptor>();
  const responseInterceptors = createInterceptors<ResFulfilled>();
  // eslint-disable-next-line prefer-const
  let instance: Instance; // assigned after requestFn is defined
  const managerTokenCache = new WeakMap<AuthManager, string>();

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
      headers: mergeHeaders(mergedDefaults.headers, cfg.headers),
    };

    // Run request interceptors
    const intercepted = await runRequestInterceptors(
      merged,
      requestInterceptors.getAll(),
    );

    const method = (intercepted.method ?? "GET") as Method;
    const retryCfg = intercepted.retry ?? defaultRetry;
    const allowRetryMethods = retryCfg.allowRetryMethods ?? [
      "GET",
      "HEAD",
      "OPTIONS",
      "DELETE",
    ];

    const logger: LoggerHooks | undefined =
      intercepted.logger ?? instance.defaults.logger ?? defaults.logger;

    // Prepare URL
    const url = buildUrl(intercepted);

    // Headers/auth/idempotency
    const headers: Headers = mergeHeaders(intercepted.headers);
    await ensureAuth(
      headers,
      intercepted.auth,
      intercepted.authManager,
      managerTokenCache,
    );
    if (intercepted.idempotency && shouldAddIdempotency(intercepted.method)) {
      const { header, makeKey } = intercepted.idempotency;
      if (!headers.has(header)) headers.set(header, makeKey());
    }

    // Body
    const body = normalizeBodyAndHeaders(intercepted.data, headers);

    // Abort and timeout
    const controller = new AbortController();
    const cleanup = mergeAbortSignals(intercepted.signal, controller);

    const doFetch = async (
      attempt: number,
      controller: AbortController,
      attemptStarted: number,
      timeoutBudgetMs: number | undefined,
    ): Promise<{
      res: globalThis.Response;
      fetchElapsed: number;
      consumedTimeout: number;
    }> => {
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      try {
        if (timeoutBudgetMs !== undefined) {
          timeoutId = setTimeout(
            () =>
              controller.abort(
                new DOMException("TimeoutError", "TimeoutError"),
              ),
            timeoutBudgetMs,
          );
        }
        logger?.onRequest?.({
          url,
          method,
          attempt,
          requestId: headers.get("x-request-id") || undefined,
        });
        const started = performance.now();
        const res = await fetch(url, {
          method: intercepted.method ?? "GET",
          headers,
          body,
          signal: controller.signal,
          credentials: intercepted.credentials,
        });
        const duration = performance.now() - started;
        logger?.onResponse?.({
          url,
          method,
          status: res.status,
          attempt,
          durationMs: duration,
        });
        const fetchElapsed = performance.now() - attemptStarted;
        const consumedTimeout = timeoutBudgetMs
          ? Math.min(fetchElapsed, timeoutBudgetMs)
          : fetchElapsed;
        return { res, fetchElapsed, consumedTimeout };
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    };

    // Retry loop
    const validate = intercepted.validateStatus ?? defaultValidateStatus;
    let attempt = 0;
    let lastError: unknown;
    let didRefresh = false;
    let retryController = controller;
    let retryCleanup = cleanup;
    let remainingTimeout = intercepted.timeout;
    try {
      while (attempt < (retryCfg.retries || 0) + 1) {
        attempt++;
        const attemptStarted = performance.now();
        const currentController = retryController;
        let raw:
          | {
              res: globalThis.Response;
              fetchElapsed: number;
              consumedTimeout: number;
            }
          | undefined;
        try {
          raw = await doFetch(
            attempt,
            currentController,
            attemptStarted,
            remainingTimeout,
          );
          const rawRes = raw.res;

          if (intercepted.raw) {
            if (!validate(rawRes.status)) {
              // Normalize and throw to flow through error interceptors
              const err = toHttpsError(
                new Error("HTTP error"),
                intercepted,
                undefined,
              );
              err.status = normalizeStatus(rawRes.status);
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

          const isJson = isJsonContentType(rawRes.headers);
          const text = await rawRes.text();
          const shaped = ensureEnhancedResponse({
            status: rawRes.status,
            headers: rawRes.headers,
            data: isJson ? parseData(text) : text,
            url,
            config: intercepted,
          });

          if (!validate(rawRes.status)) {
            if (
              rawRes.status === 401 &&
              !didRefresh &&
              intercepted.authManager?.refreshToken
            ) {
              didRefresh = true;
              try {
                const newToken = await intercepted.authManager.refreshToken();
                const header =
                  intercepted.authManager.header || "authorization";
                const scheme = intercepted.authManager.scheme ?? "Bearer";
                headers.set(
                  header,
                  scheme ? `${scheme} ${newToken}` : newToken,
                );
                if (intercepted.authManager) {
                  managerTokenCache.set(intercepted.authManager, newToken);
                }
                const refreshedManager: AuthManager = {
                  ...intercepted.authManager,
                  getToken: async () => newToken,
                  refreshToken: intercepted.authManager.refreshToken,
                  header,
                  scheme,
                };
                instance.defaults.authManager = refreshedManager;
                managerTokenCache.set(refreshedManager, newToken);
                attempt--;
                continue;
              } catch (refreshErr) {
                lastError = refreshErr;
                logger?.onError?.({ url, method, attempt, error: refreshErr });
                throw refreshErr;
              }
            }
            const err = toHttpsError(
              new Error("HTTP error"),
              intercepted,
              shaped,
            );
            // Retry on configured codes
            const retryable = (
              retryCfg.retryOnHTTP ?? defaultRetry.retryOnHTTP
            )?.includes(rawRes.status);
            if (
              retryable &&
              attempt <= (retryCfg.retries || 0) &&
              allowRetryMethods.includes(method)
            ) {
              const wait = computeRetryWait(attempt, rawRes.headers, retryCfg);
              logger?.onRetry?.({
                url,
                method,
                attempt,
                waitMs: wait,
                status: rawRes.status,
              });
              if (intercepted.timeout && raw) {
                remainingTimeout = Math.max(
                  remainingTimeout !== undefined
                    ? remainingTimeout - raw.consumedTimeout
                    : intercepted.timeout! - raw.fetchElapsed,
                  0,
                );
                if (remainingTimeout === 0) {
                  throw toHttpsError(
                    new DOMException("TimeoutError", "TimeoutError"),
                    intercepted,
                    shaped,
                  );
                }
                retryCleanup();
                remainingTimeout = Math.max(remainingTimeout - wait, 0);
                retryController = new AbortController();
                retryCleanup = mergeAbortSignals(
                  intercepted.signal,
                  retryController,
                );
              }
              try {
                await sleep(wait, retryController.signal);
              } catch (sleepErr) {
                throw toHttpsError(sleepErr, intercepted);
              }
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
          // Token refresh path (single retry per request)
          if (
            status === 401 &&
            !didRefresh &&
            intercepted.authManager?.refreshToken
          ) {
            didRefresh = true;
            try {
              const newToken =
                await intercepted.authManager.refreshToken(httpErr);
              const header = intercepted.authManager.header || "authorization";
              const scheme = intercepted.authManager.scheme ?? "Bearer";
              headers.set(header, scheme ? `${scheme} ${newToken}` : newToken);
              if (intercepted.authManager) {
                managerTokenCache.set(intercepted.authManager, newToken);
              }
              // refresh defaults for subsequent requests
              const refreshedManager: AuthManager = {
                ...intercepted.authManager,
                getToken: async () => newToken,
                refreshToken: intercepted.authManager.refreshToken,
                header,
                scheme,
              };
              instance.defaults.authManager = refreshedManager;
              managerTokenCache.set(refreshedManager, newToken);
              attempt--;
              continue;
            } catch (refreshErr) {
              lastError = refreshErr;
              logger?.onError?.({ url, method, attempt, error: refreshErr });
              throw refreshErr;
            }
          }

          const shouldRetry =
            (status == null ||
              (retryCfg.retryOnHTTP ?? defaultRetry.retryOnHTTP)?.includes(
                status,
              )) &&
            allowRetryMethods.includes(method);
          if (shouldRetry && attempt <= (retryCfg.retries || 0)) {
            const wait = computeRetryWait(
              attempt,
              httpErr.response?.headers,
              retryCfg,
            );
            logger?.onRetry?.({
              url,
              method,
              attempt,
              waitMs: wait,
              status,
              error: httpErr,
            });
            try {
              await sleep(wait, retryController.signal);
            } catch (sleepErr) {
              throw toHttpsError(sleepErr, intercepted);
            }
            continue;
          }
          // Run error interceptors chain - may recover
          const recovered = await runResponseRejected(
            httpErr,
            responseInterceptors.getAll(),
          );
          if (recovered) {
            if (recovered instanceof Response) {
              if (intercepted.raw) return recovered;
              const isJson = isJsonContentType(recovered.headers);
              const text = await recovered.text();
              const shapedRecovered = ensureEnhancedResponse({
                status: recovered.status,
                headers: recovered.headers,
                data: isJson ? parseData(text) : text,
                url,
                config: intercepted,
              });
              return shapedRecovered;
            }
            return recovered;
          }
          logger?.onError?.({ url, method, attempt, error: httpErr });
          throw httpErr;
        }
      }

      // Exhausted
      throw lastError;
    } finally {
      retryCleanup();
    }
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
