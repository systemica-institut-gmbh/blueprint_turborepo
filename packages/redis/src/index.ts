export { connectToRedis, IORedis } from "./processors/connectToRedis";
export { pingRedis } from "./processors/pingRedis";
export {
  shutdownRedis,
  autoGracefulShutdown,
} from "./processors/autoGracefulShutdown";
export type { RedisConfig, ResolvedRedisConfig } from "./interfaces/redis";
export {
  getRedisConfig,
  setConfig as setRedisConfig,
  addConfig as addRedisConfig,
  updateConfig as updateRedisConfig,
} from "./configs/redis";
