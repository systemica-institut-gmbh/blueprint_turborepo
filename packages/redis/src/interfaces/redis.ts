export interface RedisConfig {
  REDIS_HOST?: string;
  REDIS_PORT?: string | number;
  REDIS_PASSWORD?: string;
  REDIS_DB?: string | number;
  REDIS_MAX_RETRIES_PER_REQUEST?: string | number | null;
}

export interface ResolvedRedisConfig {
  REDIS_HOST: string;
  REDIS_PORT: number;
  REDIS_PASSWORD?: string;
  REDIS_DB: number;
  REDIS_MAX_RETRIES_PER_REQUEST: number | null;
}
