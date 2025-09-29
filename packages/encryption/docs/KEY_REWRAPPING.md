# KEK Re-wrapping Guide

Rotate Key Encryption Keys (KEKs) without changing ciphertext. Rewrapping
updates only the wrapped DEK metadata and preserves data ciphertext.

## Overview

Per encrypted field:

1. Unwrap the DEK with the old KEK (strictly verify KEK id/version from header
   before decrypt)
2. Re-wrap the same DEK with the new KEK version
3. Update envelope metadata; ciphertext remains identical

Benefits:

- Faster than full re-encryption
- Safer (less data churn)
- Scales with metadata-only updates

## Diagram

```
[Before] ciphertext: C, wrappedDEK1: {kid: KEK1, kekVersion: v1}
   =>   ciphertext: C, wrappedDEK1: {kid: KEK1, kekVersion: v2} [After]
```

## Programmatic API

```ts
import { RewrappingService } from "@rrfo/encryption";

const svc = new RewrappingService();
await svc.initialize();

// Analyze documents that would be affected
const impact = await svc.getImpactAnalysis(User, "KEK1", "v1");

// Rewrap one document: KEK1 v1 -> v2
// Returns true; continues other fields on per-field failure
await svc.rewrapDocument(doc, "KEK1", "v1", "v2", false);
```

Behavior details:

- Continues to next field on error (does not fail entire document)
- Marks and persists `_encryption` via raw collection update to avoid middleware
  interference
- Dry-run (`dryRun: true`) makes no changes and returns true

## CLI

```bash
# Using the package CLI (Service Account / Connect / env modes supported)
npx -y @rrfo/encryption rewrap-keys \
  --kek KEK1 \
  --from v1 \
  --to v2 \
  --collections "users,profiles" \
  --batch-size 100 \
  --dry-run
```

Options:

- `--kek` KEK1|KEK2
- `--from`, `--to` versions (e.g., v1 → v2)
- `--collections` comma list (omit to process all collections)
- `--batch-size` number (default 100)
- `--dry-run`
- `--mongodb-uri` connection string

## Kubernetes job

Use `k8s/rewrap-job.yaml` and `scripts/trigger-rewrap.sh` to run rewrapping in a
cluster.

```bash
kubectl apply -f k8s/rewrap-job.yaml
./scripts/trigger-rewrap.sh KEK1 v1 v2 "users,documents" 100 --follow
```

## Best practices

- Always dry-run first
- Start with a single collection and small batch
- Monitor logs and keep backups for major rotations

## Troubleshooting

- KEK access errors: ensure the target version exists (1Password or env)
- Decrypt failures: stored `kid/kver` must match available KEKs
- No-op results: ensure documents have `_encryption` metadata and from-version
  present

## 1Password notes

Selection order:

1. `USE_ENV_KEYS=true` → env KEKs (dev/test)
2. Connect variables set → Connect SDK
3. Service Account token set → Cloud SDK
