import { createHttps, type Instance } from "@repo/https";
import { mapFileApiError } from "../errors/fileapi";

export interface FileApiConfig {
  baseUrl: string;
  requestTimeoutMs: number;
  apiKey?: string;
}

let cachedClient: Instance | null = null;
let cachedConfig: FileApiConfig | null = null;

function resolveEnvConfig(): FileApiConfig {
  const baseUrl = process.env.FILEAPI_BASE_URL;
  const apiKey = process.env.FILEAPI_API_KEY;
  const timeoutRaw = process.env.FILEAPI_REQUEST_TIMEOUT_MS;

  if (!baseUrl) {
    throw new Error("FILEAPI_BASE_URL is not set");
  }

  const timeout = timeoutRaw ? Number.parseInt(timeoutRaw, 10) : 60_000;
  if (Number.isNaN(timeout) || timeout <= 0) {
    throw new Error("FILEAPI_REQUEST_TIMEOUT_MS must be a positive number");
  }

  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    requestTimeoutMs: timeout,
    apiKey,
  };
}

function sanitizeBaseUrl(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new Error("baseUrl must be a non-empty string");
  }
  return trimmed.replace(/\/+$/, "");
}

function resolvePositiveTimeout(
  timeout: number | undefined,
  fallback: number,
): number {
  if (timeout === undefined) {
    return fallback;
  }
  if (!Number.isFinite(timeout) || timeout <= 0) {
    throw new Error("requestTimeoutMs must be a positive number");
  }
  return timeout;
}

export function getFileApiConfig(): FileApiConfig {
  if (!cachedConfig) {
    cachedConfig = resolveEnvConfig();
  }
  return cachedConfig;
}

export function setFileApiConfig(config: Partial<FileApiConfig>): void {
  const hasApiKey = Object.prototype.hasOwnProperty.call(config, "apiKey");

  const envAvailable = typeof process.env.FILEAPI_BASE_URL === "string";
  let envConfig: FileApiConfig | null = null;
  const loadEnvConfig = () => {
    if (!envConfig) {
      envConfig = resolveEnvConfig();
    }
    return envConfig;
  };

  const prior = cachedConfig ?? (envAvailable ? loadEnvConfig() : undefined);

  const baseSource =
    config.baseUrl ?? prior?.baseUrl ?? loadEnvConfig().baseUrl;
  const baseUrl = sanitizeBaseUrl(baseSource);

  const timeoutFallback = prior?.requestTimeoutMs ?? 60_000;
  const requestTimeoutMs = resolvePositiveTimeout(
    config.requestTimeoutMs,
    timeoutFallback,
  );

  const apiKey = hasApiKey
    ? config.apiKey
    : (prior?.apiKey ?? (envAvailable ? loadEnvConfig().apiKey : undefined));

  cachedConfig = {
    baseUrl,
    requestTimeoutMs,
    apiKey,
  };

  cachedClient = null;
}

export function resetCachedFileApi(): void {
  cachedClient = null;
}

export function getFileApiClient(): Instance {
  if (!cachedClient) {
    const config = getFileApiConfig();
    cachedClient = createHttps({
      baseURL: config.baseUrl,
      timeout: config.requestTimeoutMs,
    });

    cachedClient.interceptors.response.use(
      (response) => response,
      (error) => {
        throw mapFileApiError(error);
      },
    );
  }

  return cachedClient;
}
