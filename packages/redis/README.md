# @repo/redis

Redis utilities (precompiled) with clean barrel exports.

## Exports

- `connectToRedis(afterConnectCallback?)`
- `pingRedis()`
- `shutdownRedis()`
- `autoGracefulShutdown()`
- Config helpers: `getRedisConfig`, `setRedisConfig`, `addRedisConfig`,
  `updateRedisConfig`
- Types: `RedisConfig`, `ResolvedRedisConfig`

## Configuration

Config values are resolved from the active config first, then environment
variables (fallback), similar to `@repo/mongodb` configs.

Available keys:

- `REDIS_HOST`
- `REDIS_PORT`
- `REDIS_PASSWORD`
- `REDIS_DB`
- `REDIS_MAX_RETRIES_PER_REQUEST` (number or `null`)

### Example: set config programmatically

```ts
import {
  setRedisConfig,
  updateRedisConfig,
  getRedisConfig,
  connectToRedis,
  pingRedis,
  shutdownRedis,
  autoGracefulShutdown,
} from "@repo/redis";

// select config key
setRedisConfig("default");

// override values (these take precedence over envs)
updateRedisConfig("default", {
  REDIS_HOST: "localhost",
  REDIS_PORT: 6379,
  REDIS_DB: 0,
  REDIS_MAX_RETRIES_PER_REQUEST: null,
});

// read resolved config
const cfg = getRedisConfig();
console.log(cfg.REDIS_HOST);

// connect (returns a shared IORedis client)
const client = connectToRedis();

// optional: auto-shutdown on process signals
autoGracefulShutdown(client);

// ping
const isAlive = await pingRedis(client);
console.log(isAlive);

// manual shutdown (if needed)
await shutdownRedis(client);
```

### Example: use env fallbacks

```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
# set to a number or the string "null" to disable
REDIS_MAX_RETRIES_PER_REQUEST=null
```
