import IORedis, { type RedisOptions } from "ioredis";
// import logger from "@blueprint/shared/utils/logging/logger";

let redis: IORedis | undefined;

/**
 * Initializes a Redis client using the ioredis library.
 *
 * @param {?number} [port]
 * @param {?string} [host]
 * @param {RedisOptions} [options={ maxRetriesPerRequest: null }]
 * @returns {IORedis}
 */
export const initRedisClient = (
  port?: number,
  host?: string,
  options: RedisOptions = { maxRetriesPerRequest: null }
): IORedis => {
  if (redis) return redis;

  try {
    const envPort = process.env.REDIS_PORT
      ? Number(process.env.REDIS_PORT)
      : undefined;
    const envHost = process.env.REDIS_HOST || undefined;
    const envPassword = process.env.REDIS_PASSWORD || undefined;

    const updatePort = port ?? envPort ?? 6379;
    const updateHost = host ?? envHost ?? "localhost";

    // Add password to options if provided
    const redisOptions: RedisOptions = {
      ...options,
      ...(envPassword && { password: envPassword }),
    };

    redis = new IORedis(updatePort, updateHost, redisOptions);
    console.info(`Connected to Redis on ${updateHost}:${updatePort}`);
  } catch (error) {
    console.error(`Failed to connect to Redis on ${host}:${port}: ${error}`);

    process.exit(1);
  }

  return redis;
};
