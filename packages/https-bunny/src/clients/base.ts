import {
  createHttps,
  type HttpsConfig,
  type Instance,
  type RequestConfig,
} from "@repo/https";
import { resolveEnvBunnyConfig } from "../configs/bunny";

export interface ResolvedBunnyClientConfig {
  baseUrl: string;
  apiKey: string;
  zone: string;
}

export interface BunnyClientContext {
  http: Instance;
  resolved: ResolvedBunnyClientConfig;
  withAccessKey: <T extends Omit<RequestConfig, "url" | "method">>(
    cfg?: T,
  ) => T;
  composePath: (key: string, opts?: { directory?: boolean }) => string;
}

export const DEFAULT_BUNNY_TIMEOUT_MS = 30_000;

export const DEFAULT_BUNNY_RETRY: HttpsConfig["retry"] = {
  retries: 5,
  baseDelayMs: 200,
  jitterRatio: 0.2,
  retryOnHTTP: [429, 500, 502, 503, 504],
  allowRetryMethods: ["GET", "HEAD", "OPTIONS", "DELETE", "PUT", "POST"],
  retryAfterCapMs: 60_000,
};

export const DEFAULT_BUNNY_IDEMPOTENCY = {
  header: "Idempotency-Key",
  makeKey: () => crypto.randomUUID(),
};

export function createBunnyClientContext(): BunnyClientContext {
  const envConfig = resolveEnvBunnyConfig();

  const resolved: ResolvedBunnyClientConfig = {
    baseUrl: envConfig.baseUrl,
    apiKey: envConfig.apiKey,
    zone: envConfig.zone,
  };

  const baseConfig: HttpsConfig = {
    timeout: DEFAULT_BUNNY_TIMEOUT_MS,
    retry: DEFAULT_BUNNY_RETRY,
    idempotency: DEFAULT_BUNNY_IDEMPOTENCY,
  };

  const headers = new Headers(baseConfig.headers as HeadersInit | undefined);
  if (resolved.apiKey) {
    headers.set("AccessKey", resolved.apiKey);
  }

  const http = createHttps({
    ...baseConfig,
    baseURL: `${resolved.baseUrl}/${resolved.zone}/`,
    headers,
  });

  const encodeKey = (raw: string, { directory = false } = {}) => {
    if (typeof raw !== "string") {
      throw new TypeError("Bunny storage keys must be strings");
    }

    let candidate = raw.trim();

    if (/^https?:\/\//iu.test(candidate)) {
      try {
        const url = new URL(candidate);
        candidate = url.pathname;
      } catch {
        candidate = candidate.replace(/^https?:\/\//iu, "");
      }
    }

    candidate = candidate.replace(/^\/+/u, "");

    const zoneLower =
      typeof resolved.zone === "string" ? resolved.zone.toLowerCase() : "";
    if (zoneLower) {
      const lower = candidate.toLowerCase();
      if (lower.startsWith(`${zoneLower}/`)) {
        candidate = candidate.slice(resolved.zone.length + 1);
      } else if (lower === zoneLower) {
        candidate = "";
      }
    }

    candidate = candidate.replace(/^\/+/u, "").replace(/\/+/gu, "/");

    const segments = candidate
      .split("/")
      .map((segment) => segment.trim())
      .filter((segment) => segment.length > 0);

    const encodedSegments = segments.map((segment) => {
      if (/%2[fF]/u.test(segment)) {
        throw new Error(
          "Bunny storage keys must not contain encoded slashes (%2F)",
        );
      }

      let decoded = segment;
      if (/%[0-9A-Fa-f]{2}/u.test(segment)) {
        try {
          decoded = decodeURIComponent(segment);
        } catch {
          decoded = segment;
        }
      }

      const normalizedSegment = decoded.normalize("NFC");

      const encoded = encodeURIComponent(normalizedSegment)
        .replace(
          /[!'()*]/g,
          (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
        )
        .replace(/%[0-9a-f]{2}/g, (match) => match.toUpperCase());

      return encoded;
    });

    const joined = encodedSegments.join("/");

    if (directory) {
      if (joined) {
        return `${joined}/`;
      }
      return "";
    }

    return joined;
  };

  const composePath = (key: string, opts?: { directory?: boolean }) =>
    encodeKey(key, { directory: opts?.directory ?? false });

  const withAccessKey = <T extends Omit<RequestConfig, "url" | "method">>(
    cfg?: T,
  ): T => {
    const headers = new Headers(cfg?.headers as HeadersInit | undefined);
    if (resolved.apiKey && !headers.has("AccessKey")) {
      headers.set("AccessKey", resolved.apiKey);
    }
    return { ...cfg, headers } as T;
  };

  return {
    http,
    resolved,
    composePath,
    withAccessKey,
  };
}
