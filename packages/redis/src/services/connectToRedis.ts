import IORedis, { type RedisOptions } from "ioredis";
import { getRedisConfig } from "../configs/redis";
import { autoGracefulShutdown } from "../processors/autoGracefulShutdown";

let client: IORedis | undefined;

export function connectToRedis(afterConnectCallback?: () => void): IORedis {
  if (client) return client;

  const {
    REDIS_HOST,
    REDIS_PORT,
    REDIS_PASSWORD,
    REDIS_DB,
    REDIS_MAX_RETRIES_PER_REQUEST,
  } = getRedisConfig();

  try {
    const options: RedisOptions = {
      db: REDIS_DB,
      maxRetriesPerRequest: REDIS_MAX_RETRIES_PER_REQUEST,
      ...(REDIS_PASSWORD && { password: REDIS_PASSWORD }),
    };

    client = new IORedis(REDIS_PORT, REDIS_HOST, options);
    console.info(`Connected to Redis on ${REDIS_HOST}:${REDIS_PORT}`);

    // Install graceful shutdown hooks after establishing the connection
    autoGracefulShutdown(client);

    afterConnectCallback?.();
  } catch (error) {
    console.error(
      `Failed to connect to Redis on ${REDIS_HOST}:${REDIS_PORT}: ${error}`,
    );
    process.exit(1);
  }

  return client;
}

export { IORedis };
