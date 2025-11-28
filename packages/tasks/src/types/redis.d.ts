declare module "@repo/redis" {
  export interface RedisConfigShape {
    REDIS_HOST: string;
    REDIS_PORT: number;
    REDIS_PASSWORD?: string;
    REDIS_DB: number;
    REDIS_MAX_RETRIES_PER_REQUEST: number | null;
  }

  export function getRedisConfig(): RedisConfigShape;
  export function connectToRedis(): unknown;
  export function pingRedis(): Promise<boolean>;
}
