import type { MongoConfig, ResolvedMongoConfig } from "../interfaces/mongodb";

export const configs: Record<string, Partial<MongoConfig>> = {
  default: {},
};

let currentKey: keyof typeof configs = "default";

export function setConfig(configKey: keyof typeof configs): void {
  if (configs[configKey]) {
    currentKey = configKey;
  } else {
    throw new Error(`Config "${String(configKey)}" not found`);
  }
}

export function getMongoConfig(): ResolvedMongoConfig {
  const cfg = configs[currentKey] || {};
  const DB_URL = (cfg.DB_URL || process.env.DB_URL || "") as string;
  const DB_URL_DEVELOPMENT = (cfg.DB_URL_DEVELOPMENT ||
    process.env.DB_URL_DEVELOPMENT ||
    "") as string;
  const DB_TIMEOUT = Number(cfg.DB_TIMEOUT || process.env.DB_TIMEOUT || 5000);
  const DB_POOL_SIZE = Number(
    cfg.DB_POOL_SIZE || process.env.DB_POOL_SIZE || 10,
  );
  const DB_TEST_REPLSET_COUNT = Number(
    cfg.DB_TEST_REPLSET_COUNT || process.env.DB_TEST_REPLSET_COUNT || 3,
  );
  const portsRaw =
    cfg.DB_TEST_INSTANCE_PORTS || process.env.DB_TEST_INSTANCE_PORTS;
  const DB_TEST_INSTANCE_PORTS: number[] = Array.isArray(portsRaw)
    ? (portsRaw as (string | number)[]).map((v) => Number(v))
    : String(portsRaw || "27070,27071,27072")
        .split(",")
        .map((v) => Number(v.trim()))
        .filter((n) => !Number.isNaN(n));
  return {
    DB_URL,
    DB_URL_DEVELOPMENT,
    DB_TIMEOUT,
    DB_POOL_SIZE,
    DB_TEST_REPLSET_COUNT,
    DB_TEST_INSTANCE_PORTS,
  };
}

export function addConfig(configKey: string): void {
  configs[configKey] = {};
}

export function updateConfig(
  configKey: string,
  config: Partial<MongoConfig>,
): void {
  configs[configKey] = config;
}
