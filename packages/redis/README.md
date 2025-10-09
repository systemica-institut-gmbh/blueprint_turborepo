# @repo/redis

Redis utilities (precompiled) with clean barrel exports.

## Exports

- `connectToRedis(afterConnectCallback?)`
- `pingRedis()`
- Config helpers: `getRedisConfig`
- Types: `RedisConfig`, `ResolvedRedisConfig`

## Configuration

Configuration is read strictly from environment variables (.env). All values are
required; missing or invalid values will throw errors at runtime.

Available keys:

- `REDIS_HOST`
- `REDIS_PORT`
- `REDIS_PASSWORD` (optional)
- `REDIS_DB`
- `REDIS_MAX_RETRIES_PER_REQUEST` (number or `null` as string)

### Required environment variables

```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
# set to a number or the string "null" to disable
REDIS_MAX_RETRIES_PER_REQUEST=null
```

### Example

```ts
import { getRedisConfig, connectToRedis, pingRedis } from "@repo/redis";

// read resolved config (throws if invalid/missing)
const cfg = getRedisConfig();
console.log(cfg.REDIS_HOST);

// connect (returns a shared IORedis client)
const client = connectToRedis();

// ping
const isAlive = await pingRedis(client);
console.log(isAlive);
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
