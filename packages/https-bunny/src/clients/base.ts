import { createHttps, type Instance, type RequestConfig } from "@repo/https";
import { getBunnyHttps, resolveEnvBunnyConfig } from "../configs/bunny";

export interface BunnyClientOptions {
  baseUrl?: string;
  apiKey?: string;
  zone?: string;
  http?: Instance;
}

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

export function createBunnyClientContext(
  options?: BunnyClientOptions,
): BunnyClientContext {
  const shouldUseEnv =
    !options?.http &&
    (options?.apiKey === undefined || options?.zone === undefined);

  const envConfig = shouldUseEnv ? resolveEnvBunnyConfig() : undefined;

  const resolved: ResolvedBunnyClientConfig = {
    baseUrl:
      options?.baseUrl ?? envConfig?.baseUrl ?? "https://storage.bunnycdn.com",
    apiKey: options?.apiKey ?? envConfig?.apiKey ?? "",
    zone: options?.zone ?? envConfig?.zone ?? "",
  };

  const hasExplicitOverrides =
    options?.baseUrl !== undefined ||
    options?.apiKey !== undefined ||
    options?.zone !== undefined;

  const http = resolveHttp(
    options,
    resolved,
    shouldUseEnv,
    hasExplicitOverrides,
  );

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
    if (resolved.apiKey) {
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

function resolveHttp(
  options: BunnyClientOptions | undefined,
  resolved: ResolvedBunnyClientConfig,
  shouldUseEnv: boolean,
  hasExplicitOverrides: boolean,
) {
  if (options?.http) return options.http;
  if (
    hasExplicitOverrides ||
    (!shouldUseEnv && resolved.zone && resolved.apiKey)
  ) {
    return createHttps({
      baseURL: `${resolved.baseUrl}/${resolved.zone}/`,
      headers: { AccessKey: resolved.apiKey },
    });
  }
  return shouldUseEnv
    ? getBunnyHttps()
    : createHttps({
        baseURL: `${resolved.baseUrl}/${resolved.zone}/`,
        headers: { AccessKey: resolved.apiKey },
      });
}
