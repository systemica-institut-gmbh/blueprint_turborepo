import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import {
  getBunnyPullBaseUrl,
  getBunnyHttps,
  getBunnyStorageZone,
  resetCachedBunnyHttps,
  resolveEnvBunnyConfig,
  type BunnyHeaders,
} from "../src/configs/bunny";

const requiredEnv = {
  BUNNY_STORAGE_ZONE_NAME: "zone",
  BUNNY_STORAGE_ACCESS_TOKEN: "token",
  BUNNY_PULL_ZONE_URL: "https://pull.example.com",
};

const setEnv = (values: Record<string, string>) => {
  for (const [key, value] of Object.entries(values)) {
    process.env[key] = value;
  }
};

const unsetEnv = (keys: string[]) => {
  for (const key of keys) {
    delete process.env[key];
  }
};

describe("configs/bunny", () => {
  beforeEach(() => {
    resetCachedBunnyHttps();
    unsetEnv(Object.keys(process.env).filter((k) => k.startsWith("BUNNY_")));
  });

  afterEach(() => {
    resetCachedBunnyHttps();
    unsetEnv(Object.keys(process.env).filter((k) => k.startsWith("BUNNY_")));
  });

  describe("resolveEnvBunnyConfig", () => {
    it("returns base url, api key and zone from env vars", () => {
      setEnv({
        ...requiredEnv,
        BUNNY_STORAGE_REGION: "la",
        BUNNY_STORAGE_BASE_HOSTNAME: "storage.bunnycdn.com",
      });

      const config = resolveEnvBunnyConfig();

      expect(config).toEqual({
        baseUrl: "https://la.storage.bunnycdn.com",
        apiKey: "token",
        zone: "zone",
      });
    });

    it("throws when required env vars are missing", () => {
      expect(() => resolveEnvBunnyConfig()).toThrow(
        "BUNNY_STORAGE_ZONE_NAME is not set",
      );

      setEnv({ BUNNY_STORAGE_ZONE_NAME: "zone" });
      expect(() => resolveEnvBunnyConfig()).toThrow(
        "BUNNY_STORAGE_ACCESS_TOKEN is not set",
      );
    });
  });

  describe("getBunnyHttps", () => {
    it("creates a cached https instance using env configuration", () => {
      setEnv(requiredEnv);
      const first = getBunnyHttps();
      const second = getBunnyHttps();

      expect(first).toBe(second);
      expect(first.defaults.baseURL).toBe("https://storage.bunnycdn.com/zone/");
      expect((first.defaults.headers as BunnyHeaders)?.AccessKey).toBe("token");
    });
  });

  describe("getBunnyPullBaseUrl", () => {
    it("normalizes trailing slashes and protocol", () => {
      setEnv(requiredEnv);
      process.env.BUNNY_PULL_ZONE_URL = "pull.example.com///";

      expect(getBunnyPullBaseUrl()).toBe("https://pull.example.com");
    });

    it("throws when the pull zone url is missing", () => {
      setEnv({
        BUNNY_STORAGE_ZONE_NAME: "zone",
        BUNNY_STORAGE_ACCESS_TOKEN: "token",
      });
      expect(() => getBunnyPullBaseUrl()).toThrow(
        "BUNNY_PULL_ZONE_URL is not set",
      );
    });
  });

  describe("getBunnyStorageZone", () => {
    it("returns the zone from the cached client when available", () => {
      setEnv(requiredEnv);
      const client = getBunnyHttps();

      client.defaults.baseURL = "https://storage.bunnycdn.com/derived-zone/";

      expect(getBunnyStorageZone()).toBe("derived-zone");
    });

    it("falls back to the env variable when client caching fails", () => {
      setEnv(requiredEnv);
      resetCachedBunnyHttps();

      expect(getBunnyStorageZone()).toBe("zone");
    });

    it("throws when neither client nor env is available", () => {
      expect(() => getBunnyStorageZone()).toThrow(
        "BUNNY_STORAGE_ZONE_NAME is not set",
      );
    });
  });
});
