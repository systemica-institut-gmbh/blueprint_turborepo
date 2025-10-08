import type { RedisConfig, ResolvedRedisConfig } from "../interfaces/redis";

export const configs: Record<string, Partial<RedisConfig>> = {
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

export function getRedisConfig(): ResolvedRedisConfig {
  const cfg = configs[currentKey] || {};
  const REDIS_HOST = (cfg.REDIS_HOST ||
    process.env.REDIS_HOST ||
    "localhost") as string;
  const REDIS_PORT = Number(cfg.REDIS_PORT || process.env.REDIS_PORT || 6379);
  const REDIS_PASSWORD = (cfg.REDIS_PASSWORD ||
    process.env.REDIS_PASSWORD ||
    undefined) as string | undefined;
  const REDIS_DB = Number(cfg.REDIS_DB || process.env.REDIS_DB || 0);
  const m =
    cfg.REDIS_MAX_RETRIES_PER_REQUEST ??
    process.env.REDIS_MAX_RETRIES_PER_REQUEST ??
    null;
  const REDIS_MAX_RETRIES_PER_REQUEST =
    m === null || m === "null" ? null : Number(m);
  return {
    REDIS_HOST,
    REDIS_PORT,
    REDIS_PASSWORD,
    REDIS_DB,
    REDIS_MAX_RETRIES_PER_REQUEST,
  };
}

export function addConfig(configKey: string): void {
  configs[configKey] = {};
}

export function updateConfig(
  configKey: string,
  config: Partial<RedisConfig>,
): void {
  configs[configKey] = config;
}
