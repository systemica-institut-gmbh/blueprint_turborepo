# Testing

Tests use Bun's test runner and mongodb-memory-server for integration.

## Run tests

```bash
bun test
# Filter by name or file
bun test --filter envelope
```

## Scenarios covered

- Core seal/unseal for strings, objects, buffers
- Empty inputs (empty string, empty buffer)
- Large inputs (e.g., 8MB buffer)
- "Double-encrypt" scenario (sealing an already sealed ciphertext string)
- Error paths: invalid structure, unsupported algorithm, corrupted ciphertext
- AAD/header tamper detection: kid/kver/alg/wrapVersion/context
- Wrong KEK version
- Property-based style: many random round-trips
- Rewrapping integration: dry-run, v1→v2 rotation, unchanged ciphertext
- Mongoose plugin integration: encryption/decryption, blind index queries,
  aggregation, direct DB mutation behavior

## Test environment

- Keys are generated per test via `USE_ENV_KEYS=true`
- Sodium is awaited (`await sodium.ready`) before crypto operations
- Logs are suppressed at test time
