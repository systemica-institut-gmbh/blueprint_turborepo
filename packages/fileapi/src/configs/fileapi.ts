import axios, { type AxiosInstance, type AxiosError } from "axios";
import type {
  AuthConfig,
  FileApiRuntimeConfig,
  FileApiConfigs,
  HealthResponse,
  TokenIssueResponse,
} from "../types/fileapi.ts";

export const configs: FileApiConfigs = {
  default: {
    service: {
      baseUrl: process.env.FILEAPI_BASE_URL || "http://localhost:3888",
      requestTimeoutMs: 60_000,
    },
    auth: { type: "none" },
    defaultScopes: {},
    apiKey: process.env.FILEAPI_API_KEY,
    websocket: {
      enabled: true,
      statsCheck: true,
    },
  },
};

let currentConfig: FileApiRuntimeConfig = configs.default;

export function setConfig(configKey: keyof typeof configs): void {
  if (configs[configKey]) currentConfig = configs[configKey];
  else throw new Error(`Config "${String(configKey)}" not found`);
}

export function getConfig(): FileApiRuntimeConfig {
  return currentConfig;
}

export function addConfig(configKey: string): void {
  configs[configKey] = {} as FileApiRuntimeConfig;
}

export function updateConfig(
  configKey: string,
  config: Record<string, unknown>,
): void {
  configs[configKey] = config as FileApiRuntimeConfig;
  if (currentConfig === configs.default && configKey === "default")
    currentConfig = configs.default;
}

let cachedClient: AxiosInstance | null = null;

function applyAuthHeaders(
  instance: AxiosInstance,
  auth: AuthConfig | undefined,
): void {
  delete (instance.defaults.headers.common as Record<string, string>)[
    "X-API-Key"
  ];
  delete (instance.defaults.headers.common as Record<string, string>)[
    "Authorization"
  ];
  if (!auth || auth.type === "none") return;
  if (auth.type === "apiKey")
    (instance.defaults.headers.common as Record<string, string>)["X-API-Key"] =
      auth.apiKey;
  else if (auth.type === "bearer")
    (instance.defaults.headers.common as Record<string, string>)[
      "Authorization"
    ] = `Bearer ${auth.token}`;
}

// Authentication functions integrated into the client
async function authenticateWithApiKey(
  apiKey: string,
  opts?: { signal?: AbortSignal },
): Promise<string> {
  const cfg = getConfig();
  const baseURL = (
    cfg.service?.baseUrl ||
    process.env.FILEAPI_BASE_URL ||
    "http://localhost:3888"
  ).replace(/\/+$/, "");
  const timeout = cfg.service?.requestTimeoutMs ?? 60_000;

  const tempClient = axios.create({
    baseURL,
    timeout,
    validateStatus: () => true,
  });

  const res = await tempClient.post<TokenIssueResponse>(
    "/auth/token",
    undefined,
    {
      headers: { "X-API-Key": apiKey },
      signal: opts?.signal,
    },
  );

  if (res.status < 200 || res.status >= 300)
    throw new Error(`Authenticate failed: ${res.status}`);

  return res.data.token;
}

// Health check function integrated into the client
async function performHealthCheck(opts?: {
  signal?: AbortSignal;
}): Promise<HealthResponse> {
  const cfg = getConfig();
  const baseURL = (
    cfg.service?.baseUrl ||
    process.env.FILEAPI_BASE_URL ||
    "http://localhost:3888"
  ).replace(/\/+$/, "");
  const timeout = cfg.service?.requestTimeoutMs ?? 60_000;

  const tempClient = axios.create({
    baseURL,
    timeout,
    validateStatus: () => true,
  });

  const res = await tempClient.get<HealthResponse>("/", {
    signal: opts?.signal,
  });
  if (res.status < 200 || res.status >= 300)
    throw new Error(`Health check failed: ${res.status}`);

  return res.data;
}

// Internal authentication function - not exported
async function authenticateWithApiKeyInternal(
  apiKey: string,
  opts?: { signal?: AbortSignal },
): Promise<string> {
  return authenticateWithApiKey(apiKey, opts);
}

export async function checkHealth(opts?: {
  signal?: AbortSignal;
}): Promise<HealthResponse> {
  return performHealthCheck(opts);
}

export function getFileApi(): AxiosInstance {
  const cfg = getConfig();
  const baseURL = (
    cfg.service?.baseUrl ||
    process.env.FILEAPI_BASE_URL ||
    "http://localhost:3888"
  ).replace(/\/+$/, "");
  const timeout = cfg.service?.requestTimeoutMs ?? 60_000;

  if (!cachedClient) {
    cachedClient = axios.create({
      baseURL,
      timeout,
      validateStatus: () => true,
    });

    // Add request interceptor for automatic token refresh
    cachedClient.interceptors.request.use(
      async (config) => {
        const cfg = getConfig();

        // If we have an API key configured but no bearer token, get a fresh token
        if (
          cfg.apiKey &&
          (!cfg.auth || cfg.auth.type !== "bearer" || !cfg.auth.token)
        ) {
          try {
            const token = await getFreshToken();
            setAuth({ type: "bearer", token });
            // Update the Authorization header for this request
            config.headers.Authorization = `Bearer ${token}`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        // If we have a bearer token, ensure it's set in the headers
        else if (cfg.auth?.type === "bearer" && cfg.auth.token) {
          config.headers.Authorization = `Bearer ${cfg.auth.token}`;
        }

        return config;
      },
      (error) => Promise.reject(error),
    );

    // Add response interceptor for 401 retry with fresh token
    cachedClient.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const cfg = getConfig();

        // If we get a 401 and we have an API key configured, try to refresh the token and retry
        if (error.response?.status === 401 && cfg.apiKey) {
          try {
            const originalRequest = error.config;

            // Get a fresh token
            const token = await getFreshToken();
            setAuth({ type: "bearer", token });

            // Retry the original request with the new token
            if (originalRequest && cachedClient) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return cachedClient.request(originalRequest);
            }
          } catch (refreshError) {
            // If token refresh fails, clear the auth state
            clearAuth();
            return Promise.reject(refreshError);
          }
        }

        return Promise.reject(error);
      },
    );
  } else {
    cachedClient.defaults.baseURL = baseURL;
    cachedClient.defaults.timeout = timeout;
  }

  applyAuthHeaders(cachedClient, cfg.auth as AuthConfig | undefined);
  return cachedClient;
}

function setAuth(auth: AuthConfig): void {
  currentConfig = { ...currentConfig, auth };
  if (cachedClient) applyAuthHeaders(cachedClient, auth);
}

function clearAuth(): void {
  currentConfig = {
    ...currentConfig,
    auth: { type: "none" },
  };
  if (cachedClient) applyAuthHeaders(cachedClient, { type: "none" });
}

// Get fresh token using API key from config
async function getFreshToken(opts?: { signal?: AbortSignal }): Promise<string> {
  const cfg = getConfig();
  const apiKey = cfg.apiKey;
  if (!apiKey) {
    throw new Error("No API key configured for authentication");
  }
  return authenticateWithApiKey(apiKey, opts);
}

// WebSocket configuration helpers
export function isWebSocketEnabled(): boolean {
  return currentConfig.websocket?.enabled ?? true;
}

export function isWebSocketStatsEnabled(): boolean {
  return isWebSocketEnabled() && (currentConfig.websocket?.statsCheck ?? true);
}

export function setWebSocketConfig(config: {
  enabled?: boolean;
  statsCheck?: boolean;
}): void {
  currentConfig = {
    ...currentConfig,
    websocket: {
      ...currentConfig.websocket,
      ...config,
    },
  };
}

// Authentication configuration helpers
export function isAuthenticationConfigured(): boolean {
  return Boolean(currentConfig.apiKey);
}

export function getApiKeyFromConfig(): string | undefined {
  return currentConfig.apiKey;
}
