import type { ResolvedMongoConfig } from "../interfaces/mongodb";
import { requireEnvStr, requireEnvNum } from "@repo/utils";

export function getMongoConfig(): ResolvedMongoConfig {
  const DB_URL = requireEnvStr("DB_URL");
  const DB_URL_DEVELOPMENT = requireEnvStr("DB_URL_DEVELOPMENT");
  const DB_TIMEOUT = requireEnvNum("DB_TIMEOUT");
  const DB_POOL_SIZE = requireEnvNum("DB_POOL_SIZE");
  const DB_TEST_REPLSET_COUNT = requireEnvNum("DB_TEST_REPLSET_COUNT");

  const portsRaw = requireEnvStr("DB_TEST_INSTANCE_PORTS");
  const DB_TEST_INSTANCE_PORTS = portsRaw
    .split(",")
    .map((v: string) => Number(v.trim()))
    .filter((n: number) => !Number.isNaN(n));

  if (DB_TEST_INSTANCE_PORTS.length === 0) {
    throw new Error(
      "Environment variable DB_TEST_INSTANCE_PORTS must contain at least one valid number",
    );
  }

  return {
    DB_URL,
    DB_URL_DEVELOPMENT,
    DB_TIMEOUT,
    DB_POOL_SIZE,
    DB_TEST_REPLSET_COUNT,
    DB_TEST_INSTANCE_PORTS,
  };
}
