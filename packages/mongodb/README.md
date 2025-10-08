# @repo/mongodb

MongoDB utilities (precompiled) with clean barrel exports.

## Exports

- `connectToMongoDb(afterConnectCallback?)`
- `pingMongoDb()`
- `shutdownMongoDb()`
- `autoGracefulShutdown()`
- `mongoose`
- Config helpers: `getMongoConfig`, `setMongoConfig`, `addMongoConfig`,
  `updateMongoConfig`
- Types: `MongoConfig`, `ResolvedMongoConfig`

## Configuration

Config values are resolved from the active config first, then environment
variables (fallback), similar to `@repo/pdfs` configs.

Available keys:

- `DB_URL`
- `DB_URL_DEVELOPMENT`
- `DB_TIMEOUT` (ms)
- `DB_POOL_SIZE`
- `DB_TEST_REPLSET_COUNT` (default 3)
- `DB_TEST_INSTANCE_PORTS` (array or comma-separated string, default
  `27070,27071,27072`)

### Example: set config programmatically

```ts
import {
  setMongoConfig,
  updateMongoConfig,
  getMongoConfig,
  connectToMongoDb,
  pingMongoDb,
  shutdownMongoDb,
  autoGracefulShutdown,
} from "@repo/mongodb";

// select config key
setMongoConfig("default");

// override values (these take precedence over envs)
updateMongoConfig("default", {
  DB_URL_DEVELOPMENT: "mongodb://localhost:27017/mydb",
  DB_TIMEOUT: 8000,
  DB_POOL_SIZE: 20,
  DB_TEST_REPLSET_COUNT: 3,
  DB_TEST_INSTANCE_PORTS: [27070, 27071, 27072],
});

// read resolved config
const cfg = getMongoConfig();
console.log(cfg.DB_URL_DEVELOPMENT);

// ping
const isConnected = await pingMongoDb();
console.log(isConnected);

// auto-shutdown on process signals
autoGracefulShutdown();

// connect
await connectToMongoDb();
```

### Example: use env fallbacks

```env
DB_URL=mongodb://prod:27017/app
DB_URL_DEVELOPMENT=mongodb://localhost:27017/app_dev
DB_TIMEOUT=5000
DB_POOL_SIZE=10
DB_TEST_REPLSET_COUNT=3
DB_TEST_INSTANCE_PORTS=27070,27071,27072
```
