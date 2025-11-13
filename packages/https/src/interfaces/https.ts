/* eslint-disable @typescript-eslint/no-explicit-any */
export type Method =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "HEAD"
  | "OPTIONS";

export type Retry = {
  retries: number;
  baseDelayMs: number;
  maxDelayMs?: number;
  retryOnHTTP?: number[];
  jitterRatio?: number;
  allowRetryMethods?: Method[];
  retryAfterCapMs?: number;
};

export type Auth =
  | { type: "none" }
  | { type: "apiKey"; header: string; value: string }
  | { type: "bearer"; token: string };

export type AuthManager = {
  getToken: () => Promise<string>;
  refreshToken?: (reason?: unknown) => Promise<string>;
  header?: string;
  scheme?: string;
};

export type LoggerHooks = {
  onRequest?: (ctx: {
    url: string;
    method: Method;
    attempt: number;
    requestId?: string;
  }) => void;
  onRetry?: (ctx: {
    url: string;
    method: Method;
    attempt: number;
    waitMs: number;
    status?: number;
    error?: unknown;
  }) => void;
  onResponse?: (ctx: {
    url: string;
    method: Method;
    status: number;
    attempt: number;
    durationMs: number;
  }) => void;
  onError?: (ctx: {
    url: string;
    method: Method;
    attempt: number;
    error: unknown;
  }) => void;
};

export type HttpsConfig = {
  baseURL?: string;
  headers?: HeadersInit;
  timeout?: number;
  retry?: Retry;
  auth?: Auth;
  authManager?: AuthManager;
  idempotency?: { header: string; makeKey: () => string };
  paramsSerializer?: (p: Record<string, any>) => string;
  validateStatus?: (s: number) => boolean;
  credentials?: RequestCredentials;
  logger?: LoggerHooks;
};

export type RequestConfig = {
  url: string;
  method?: Method;
  params?: Record<string, any>;
  data?: unknown;
  signal?: AbortSignal;
  raw?: boolean;
} & HttpsConfig;

export type Response<T = unknown> = {
  status: number;
  headers: Headers;
  data: T;
  url: string;
  config: RequestConfig;
};

export type ReqInterceptor = (
  cfg: RequestConfig,
) => RequestConfig | Promise<RequestConfig>;
export type ResFulfilled = <T = unknown>(
  res: Response<T>,
) => Response<T> | Promise<Response<T>>;
export type ResRejected = (
  err: unknown,
) => Response | unknown | Promise<Response | unknown>;

export type HttpsError = {
  isHttpsError: true;
  status?: number;
  requestId?: string;
  config: RequestConfig;
  response?: Response;
} & Error;

export type Instance = {
  defaults: HttpsConfig;
  interceptors: {
    request: { use(fn: ReqInterceptor): number; eject(id: number): void };
    response: {
      use(onOk: ResFulfilled, onErr?: ResRejected): number;
      eject(id: number): void;
    };
  };
  request<T = unknown>(
    config: RequestConfig & { raw?: false },
  ): Promise<Response<T>>;
  request(config: RequestConfig & { raw: true }): Promise<globalThis.Response>;
  get<T = unknown>(
    url: string,
    cfg?: Omit<RequestConfig, "url" | "method">,
  ): Promise<Response<T>>;
  delete<T = unknown>(
    url: string,
    cfg?: Omit<RequestConfig, "url" | "method">,
  ): Promise<Response<T>>;
  head<T = unknown>(
    url: string,
    cfg?: Omit<RequestConfig, "url" | "method">,
  ): Promise<Response<T>>;
  options<T = unknown>(
    url: string,
    cfg?: Omit<RequestConfig, "url" | "method">,
  ): Promise<Response<T>>;
  post<T = unknown>(
    url: string,
    data?: unknown,
    cfg?: Omit<RequestConfig, "url" | "method" | "data">,
  ): Promise<Response<T>>;
  put<T = unknown>(
    url: string,
    data?: unknown,
    cfg?: Omit<RequestConfig, "url" | "method" | "data">,
  ): Promise<Response<T>>;
  patch<T = unknown>(
    url: string,
    data?: unknown,
    cfg?: Omit<RequestConfig, "url" | "method" | "data">,
  ): Promise<Response<T>>;
};

export function isHttpsError(x: unknown): x is HttpsError {
  return (
    typeof x === "object" && x !== null && (x as any).isHttpsError === true
  );
}
