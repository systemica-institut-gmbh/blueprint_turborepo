# @repo/mongodb

MongoDB utilities (precompiled) with clean barrel exports.

## Exports

- `connectToMongoDb(afterConnectCallback?)`
- `pingMongoDb()`
- `shutdownMongoDb()`
- `autoGracefulShutdown()`
- `mongoose`
- Config helpers: `getMongoConfig`
- Types: `ResolvedMongoConfig`

## Configuration

Configuration is read strictly from environment variables (.env). All values are
required; missing or invalid values will throw errors at runtime.

Available keys:

- `DB_URL`
- `DB_URL_DEVELOPMENT`
- `DB_TIMEOUT` (ms)
- `DB_POOL_SIZE`
- `DB_TEST_REPLSET_COUNT` (default 3)
- `DB_TEST_INSTANCE_PORTS` (array or comma-separated string, default
  `27070,27071,27072`)

### Required environment variables

```env
DB_URL=mongodb://prod:27017/app
DB_URL_DEVELOPMENT=mongodb://localhost:27017/app_dev
DB_TIMEOUT=5000
DB_POOL_SIZE=10
DB_TEST_REPLSET_COUNT=3
DB_TEST_INSTANCE_PORTS=27070,27071,27072
### Notes

- `DB_TEST_INSTANCE_PORTS` must be a comma-separated list of numbers.
- `DB_TIMEOUT`, `DB_POOL_SIZE`, and `DB_TEST_REPLSET_COUNT` must be numbers.
```
