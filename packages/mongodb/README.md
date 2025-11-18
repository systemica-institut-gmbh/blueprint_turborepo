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
- Data retention: `dataRetentionPlugin(options?)`
- Data retention types: `DataRetentionFields`, `DataRetentionStatus`,
  `DataRetentionDocumentMethods`, `DataRetentionModelStatics`,
  `WithDataRetention`, `DataRetentionPluginOptions`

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

## Data Retention Policy

This package provides a Mongoose plugin that standardizes lifecycle metadata and
retention behavior for your documents.

### What it Adds

- **createdAt/createdBy**: When the document was created and by whom.
- **updatedAt/updatedBy**: When the document was last modified and by whom.
- **archivedAt/archivedBy**: Archive timestamp and actor; archived data is
  retained but considered inactive.
- **deletedAt/deletedBy**: Soft-delete timestamp and actor; document remains in
  the database unless TTL removes it.
- **expireAt**: Absolute timestamp when the document should be permanently
  deleted by MongoDB's TTL monitor. If not set, the document is retained
  forever.
- **status**: One of `active`, `archived`, `deleted`.
- **revisionVersion**: Monotonic integer incremented on every update (including
  query-based updates).

The plugin also creates a TTL index on `expireAt` with `expireAfterSeconds: 0`,
allowing MongoDB to delete documents automatically when `expireAt` is reached.
If `expireAt` is `null` or not set, MongoDB keeps the document indefinitely.

### Soft Delete vs TTL

- **Soft delete** sets `deletedAt` and `status = "deleted"`, but does not
  physically remove the document.
- **TTL** is the only mechanism that permanently removes documents. Set
  `expireAt` to a future `Date` to schedule deletion. Leave it `null` to retain
  indefinitely.
- If both are set, TTL takes precedence when `expireAt` is reached.

### Methods and Statics

- Instance methods:
  - `softDelete(actorId?)`
  - `archive(actorId?)`
  - `restore(actorId?)` (clears archived/deleted markers and sets
    `status = "active"`)
  - `setExpireAt(date | null | undefined)`
  - `clearExpireAt()`
  - `isDeleted()` / `isArchived()`
- Model statics:
  - `softDeleteById(id, actorId?)`
  - `archiveById(id, actorId?)`
  - `restoreById(id, actorId?)`
  - `setExpireAtById(id, date | null | undefined)`

### Actor Stamping

Provide `getActorId` to stamp `createdBy` / `updatedBy` / `archivedBy` /
`deletedBy` automatically. If it returns `undefined`, the corresponding `*By`
fields are left unset.

### Usage

```ts
import { Schema, model } from "mongoose";
import { dataRetentionPlugin } from "@repo/mongodb";

const ExampleSchema = new Schema({
  // your fields here
});

ExampleSchema.plugin(dataRetentionPlugin, {
  getActorId: () => {
    // return the current user id from your request context if available
    return undefined;
  },
});

const ExampleModel = model("Example", ExampleSchema);

// Set an absolute expiry date (hard delete by TTL monitor)
await ExampleModel.create({
  /* ... */
}).then((doc) =>
  doc.setExpireAt(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
);

// Soft delete
await ExampleModel.softDeleteById("<id>");

// Archive and restore
const doc = await ExampleModel.findById("<id>");
await doc?.archive();
await doc?.restore();
```

### Querying Recommendations

- To exclude soft-deleted records: filter with `{ status: { $ne: "deleted" } }`.
- To get only active records: `{ status: "active" }`.
- TTL removals are performed by MongoDB in the background; deletion time is
  approximate and monitored by the TTL thread (typically checked every ~60
  seconds).

### Indexes

- The plugin creates: `expireAt` TTL index with `expireAfterSeconds: 0` and a
  simple index on `status`.
- Ensure your deployment allows index creation or create these indexes during
  migrations if needed.
