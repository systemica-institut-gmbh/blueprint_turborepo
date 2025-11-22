import type { RedisConfig } from "../interfaces/redis";
import { requireEnvNum, requireEnvStr } from "@repo/utils";

export function getRedisConfig(): RedisConfig {
  // Provide sensible local defaults to improve DX when env is missing
  const REDIS_HOST = process.env.REDIS_HOST ?? "127.0.0.1";
  const REDIS_PORT = requireEnvNum("REDIS_PORT", 6379);
  const REDIS_DB = requireEnvNum("REDIS_DB", 0);

  // Optional: allow empty or unset password
  const pwd = process.env.REDIS_PASSWORD;
  const REDIS_PASSWORD = pwd && String(pwd).trim() !== "" ? pwd : undefined;

  // Optional with default; allow the string "null" to represent null
  const rawRetries =
    process.env.REDIS_MAX_RETRIES_PER_REQUEST ?? ("null" as string);
  const REDIS_MAX_RETRIES_PER_REQUEST =
    rawRetries === "null" ? null : Number(rawRetries);

  if (
    REDIS_MAX_RETRIES_PER_REQUEST !== null &&
    Number.isNaN(REDIS_MAX_RETRIES_PER_REQUEST)
  ) {
    throw new Error(
      "Environment variable REDIS_MAX_RETRIES_PER_REQUEST must be a number or 'null'",
    );
  }

  return {
    REDIS_HOST,
    REDIS_PORT,
    REDIS_PASSWORD,
    REDIS_DB,
    REDIS_MAX_RETRIES_PER_REQUEST,
  };
}
