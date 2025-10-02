/* eslint-disable turbo/no-undeclared-env-vars */
import { createHttps, type Instance, isHttpsError } from "@repo/https";
import type {
  AuthConfig,
  FileApiRuntimeConfig,
  FileApiConfigs,
  HealthResponse,
  TokenIssueResponse,
} from "../types/fileapi";

export const configs: FileApiConfigs = {
  default: {
    service: {
      baseUrl: process.env.FILEAPI_BASE_URL || "http://localhost:3888",
      requestTimeoutMs: 60_000,
    },
    auth: { type: "none" },
    defaultScopes: {},
    apiKey: process.env.FILEAPI_API_KEY,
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

let cachedClient: Instance | null = null;

function applyAuthHeaders(
  instance: Instance,
  auth: AuthConfig | undefined,
): void {
  if (!auth || auth.type === "none") {
    instance.defaults.auth = { type: "none" };
    return;
  }
  if (auth.type === "apiKey")
    instance.defaults.auth = {
      type: "apiKey",
      header: "X-API-Key",
      value: auth.apiKey,
    };
  else if (auth.type === "bearer")
    instance.defaults.auth = {
      type: "bearer",
      token: auth.token,
    };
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

  const tempClient = createHttps({
    baseURL,
    timeout,
    auth: { type: "apiKey", header: "X-API-Key", value: apiKey },
  });

  const res = await tempClient.post<TokenIssueResponse>(
    "/auth/token",
    undefined,
    {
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

  const tempClient = createHttps({
    baseURL,
    timeout,
  });

  const res = await tempClient.get<HealthResponse>("/", {
    signal: opts?.signal,
  });
  if (res.status < 200 || res.status >= 300)
    throw new Error(`Health check failed: ${res.status}`);

  return res.data;
}

export async function checkHealth(opts?: {
  signal?: AbortSignal;
}): Promise<HealthResponse> {
  return performHealthCheck(opts);
}

export function clearCachedClient(): void {
  cachedClient = null;
}

export function getFileApi(): Instance {
  const cfg = getConfig();
  const baseURL = (
    cfg.service?.baseUrl ||
    process.env.FILEAPI_BASE_URL ||
    "http://localhost:3888"
  ).replace(/\/+$/, "");
  const timeout = cfg.service?.requestTimeoutMs ?? 60_000;

  if (!cachedClient) {
    cachedClient = createHttps({
      baseURL,
      timeout,
    });

    // Add request interceptor for automatic token refresh
    cachedClient.interceptors.request.use(async (config) => {
      const cfg = getConfig();

      // If we have an API key configured but no bearer token, get a fresh token
      if (
        cfg.apiKey &&
        (!cfg.auth || cfg.auth.type !== "bearer" || !cfg.auth.token)
      ) {
        try {
          const token = await getFreshToken();
          setAuth({ type: "bearer", token });
          // Update the auth for this request
          config.auth = { type: "bearer" as const, token };
        } catch (error) {
          return Promise.reject(error);
        }
      }
      // If we have a bearer token, ensure it's set in the config
      else if (cfg.auth?.type === "bearer" && cfg.auth.token) {
        config.auth = { type: "bearer" as const, token: cfg.auth.token };
      }

      return config;
    });

    // Add response interceptor for 401 retry with fresh token
    cachedClient.interceptors.response.use(
      (response) => response,
      async (error) => {
        const cfg = getConfig();

        // If we get a 401 and we have an API key configured, try to refresh the token and retry
        if (isHttpsError(error) && error.status === 401 && cfg.apiKey) {
          try {
            // Get a fresh token
            const token = await getFreshToken();
            setAuth({ type: "bearer", token });

            // Retry the original request with the new token
            if (error.config) {
              const retryConfig = {
                ...error.config,
                auth: { type: "bearer" as const, token },
                raw: false as const,
              };
              return cachedClient!.request(retryConfig);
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
