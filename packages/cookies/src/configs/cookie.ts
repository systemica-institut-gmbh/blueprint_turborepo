import { type CookieConfig } from "../interfaces/cookie";

export const cookieConfigs: Record<string, CookieConfig> = {
  default: {
    mandatoryCookies: process.env.MANDATORY_COOKIES?.split(",") || [],
    cookieExpirationMs:
      parseInt(process.env.COOKIE_EXPIRATION || "3600", 10) * 1000,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite:
      (process.env.COOKIE_SAMESITE as "strict" | "lax" | "none") || "strict",

    cookiePolicies: {
      essential: [
        {
          name: "XSRF-TOKEN",
          purpose: "Used to prevent cross-site request forgery.",
          expirationMs: 1000 * 60 * 60 * 24 * 365, // 1 year
        },
        {
          name: "session-id",
          purpose: "Used to identify the user's session.",
          expirationMs: 1000 * 60 * 60 * 24 * 365, // 1 year
        },
        {
          name: "accessToken",
          purpose: "Used to identify the user's access token.",
          expirationMs: 1000 * 60 * 60 * 24 * 365, // 1 year
        },
        {
          name: "refreshToken",
          purpose: "Used to identify the user's refresh token.",
          expirationMs: 1000 * 60 * 60 * 24 * 365, // 1 year
        },
      ],
      external: [
        {
          name: "Google Analytics",
          purpose: "Used to track user behavior on the website.",
          expirationMs: 1000 * 60 * 60 * 24 * 365, // 1 year
        },
      ],
    },
  },
  incidentManagement: {
    mandatoryCookies: process.env.MANDATORY_COOKIES?.split(",") || [],
    cookieExpirationMs:
      parseInt(process.env.COOKIE_EXPIRATION || "3600", 10) * 1000,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite:
      (process.env.COOKIE_SAMESITE as "strict" | "lax" | "none") || "strict",

    cookiePolicies: {
      essential: [
        {
          name: "XSRF-TOKEN",
          purpose: "Used to prevent cross-site request forgery.",
          expirationMs: 1000 * 60 * 60 * 24 * 365, // 1 year
        },
        {
          name: "session-id",
          purpose: "Used to identify the user's session.",
          expirationMs: 1000 * 60 * 60 * 24 * 365, // 1 year
        },
      ],
      external: [
        {
          name: "Google Analytics",
          purpose: "Used to track user behavior on the website.",
          expirationMs: 1000 * 60 * 60 * 24 * 365, // 1 year
        },
      ],
    },
  },
};

let currentCookieConfig: CookieConfig | undefined = cookieConfigs.default;

export function setConfig(configKey: keyof typeof cookieConfigs): void {
  const config = cookieConfigs[configKey];
  if (!config) {
    throw new Error(`Cookie config "${configKey}" not found.`);
  }
  currentCookieConfig = config;
}

export function getConfig(): CookieConfig {
  if (!currentCookieConfig) {
    throw new Error("Cookie config not initialized. Call setConfig first.");
  }
  return currentCookieConfig;
}

export function addConfig(configKey: string, config: CookieConfig): void {
  cookieConfigs[configKey] = config;
}

export function updateConfig(configKey: string, config: CookieConfig): void {
  if (!cookieConfigs[configKey]) {
    throw new Error(`Cannot update non-existent cookie config "${configKey}"`);
  }
  cookieConfigs[configKey] = config;
}
