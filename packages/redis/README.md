# @repo/redis

Redis utilities (precompiled) with clean barrel exports.

## Exports

- `connectToRedis(afterConnectCallback?)`
- `pingRedis(client)`
- Note: `getRedisConfig()` is internal and not exported from the package barrel.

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
import { connectToRedis, pingRedis } from "@repo/redis";

// Connect (returns a shared IORedis client).
// Graceful shutdown hooks are installed automatically (SIGINT/SIGTERM, etc.).
const client = connectToRedis();

// Ping
const isAlive = await pingRedis(client);
console.log("redis alive:", isAlive);
```

### Bun scripts (in this repo)

```bash
# build once
bun run -C packages/redis build

# or watch during development
bun run -C packages/redis dev
```
