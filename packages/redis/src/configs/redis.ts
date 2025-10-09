import type { ResolvedRedisConfig } from "../interfaces/redis";
import { requireEnvNum, requireEnvStr } from "@repo/utils";

export function getRedisConfig(): ResolvedRedisConfig {
  const REDIS_HOST = requireEnvStr("REDIS_HOST");
  const REDIS_PORT = requireEnvNum("REDIS_PORT");
  const REDIS_DB = requireEnvNum("REDIS_DB");

  // Optional: allow empty or unset password
  const pwd = process.env.REDIS_PASSWORD;
  const REDIS_PASSWORD = pwd && String(pwd).trim() !== "" ? pwd : undefined;

  // Require a value; allow the string "null" to represent null
  const rawRetries = requireEnvStr("REDIS_MAX_RETRIES_PER_REQUEST");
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
