/* eslint-disable turbo/no-undeclared-env-vars */
import { createHttps, type Instance } from "@repo/https";

let cachedClient: Instance | null = null;

export const getBunnyApi = (): Instance => {
  if (cachedClient) return cachedClient;

  const zoneName = process.env.BUNNY_STORAGE_ZONE_NAME;
  const accessToken = process.env.BUNNY_STORAGE_ACCESS_TOKEN;
  const region = process.env.BUNNY_STORAGE_REGION || ""; // e.g. "ny", "la", "sg"; empty for DE region
  const baseHostname =
    process.env.BUNNY_STORAGE_BASE_HOSTNAME || "storage.bunnycdn.com";

  if (!zoneName) throw new Error("BUNNY_STORAGE_ZONE_NAME is not set");
  if (!accessToken) throw new Error("BUNNY_STORAGE_ACCESS_TOKEN is not set");

  const hostPrefix = region ? `${region}.` : "";
  const storageHostname = `${hostPrefix}${baseHostname}`;
  const baseURL = `https://${storageHostname}/${zoneName}/`;

  cachedClient = createHttps({
    baseURL,
    headers: { AccessKey: accessToken },
    // Let callers inspect status codes themselves instead of throwing
    validateStatus: () => true,
  });
  return cachedClient;
};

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
    const api = getBunnyApi();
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
