const DEFAULT_BASE_URL = "https://fileapi.rrfo.de";
const DEFAULT_REQUEST_TIMEOUT_MS = 60_000;

export interface FileApiConfig {
  baseUrl: string;
  requestTimeoutMs: number;
  apiKey: string;
}

function sanitizeBaseUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error("FILEAPI_BASE_URL is not set");
  }
  return trimmed.replace(/\/+$/u, "");
}

function resolveTimeout(raw: string | undefined): number {
  if (!raw) {
    return DEFAULT_REQUEST_TIMEOUT_MS;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error("FILEAPI_REQUEST_TIMEOUT_MS must be a positive number");
  }
  return parsed;
}

export function resolveEnvFileApiConfig(): FileApiConfig {
  const baseUrl = sanitizeBaseUrl(
    process.env.FILEAPI_BASE_URL ?? DEFAULT_BASE_URL,
  );
  const requestTimeoutMs = resolveTimeout(
    process.env.FILEAPI_REQUEST_TIMEOUT_MS,
  );
  const apiKey = (process.env.FILEAPI_API_KEY ?? "").trim();
  if (!apiKey) {
    throw new Error("FILEAPI_API_KEY is not set");
  }

  return {
    baseUrl,
    requestTimeoutMs,
    apiKey,
  } satisfies FileApiConfig;
}
