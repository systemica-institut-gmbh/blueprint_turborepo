/* eslint-disable turbo/no-undeclared-env-vars */
import { createHttps, type Instance } from "@repo/https";

let cachedHttp: Instance | null = null;

export interface BunnyConfig {
  baseUrl: string;
  apiKey: string;
  zone: string;
}

export interface BunnyHeaders {
  AccessKey: string;
  [key: string]: string;
}

export function resolveEnvBunnyConfig(): BunnyConfig {
  const zone = process.env.BUNNY_STORAGE_ZONE_NAME;
  const apiKey = process.env.BUNNY_STORAGE_ACCESS_TOKEN;
  const region = process.env.BUNNY_STORAGE_REGION || "";
  const baseHostname =
    process.env.BUNNY_STORAGE_BASE_HOSTNAME || "storage.bunnycdn.com";

  if (!zone) throw new Error("BUNNY_STORAGE_ZONE_NAME is not set");
  if (!apiKey) throw new Error("BUNNY_STORAGE_ACCESS_TOKEN is not set");

  const hostPrefix = region ? `${region}.` : "";
  const storageHostname = `${hostPrefix}${baseHostname}`;
  const baseUrl = `https://${storageHostname}`;

  return { baseUrl, apiKey, zone };
}

export function getBunnyHttps(): Instance {
  if (!cachedHttp) {
    const { baseUrl, apiKey, zone } = resolveEnvBunnyConfig();
    cachedHttp = createHttps({
      baseURL: `${baseUrl}/${zone}/`,
      headers: { AccessKey: apiKey },
    });
  }
  return cachedHttp;
}

export function resetCachedBunnyHttps(): void {
  cachedHttp = null;
}

export const getBunnyPullBaseUrl = (): string => {
  const pull = process.env.BUNNY_PULL_ZONE_URL;
  if (!pull) throw new Error("BUNNY_PULL_ZONE_URL is not set");
  let normalized = pull.replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }
  return normalized;
};

export const getBunnyStorageZone = (): string => {
  // Prefer deriving from initialized client baseURL
  try {
    const api = getBunnyHttps();
    const base = (api as Instance).defaults?.baseURL || "";
    if (typeof base === "string" && base) {
      const url = new URL(base);
      const segments = url.pathname.replace(/^\/+|\/+$/g, "").split("/");
      if (segments[0]) return segments[0];
    }
  } catch {
    /* ignore derive failures */
  }
  const zoneName = process.env.BUNNY_STORAGE_ZONE_NAME;
  if (!zoneName) throw new Error("BUNNY_STORAGE_ZONE_NAME is not set");
  return zoneName;
};
