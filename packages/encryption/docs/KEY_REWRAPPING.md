# KEK Re-wrapping Guide

This guide explains how to rotate Key Encryption Keys (KEKs) using the re-wrapping approach, which is much more efficient than full re-encryption.

## Overview

**Re-wrapping** updates the key encryption without touching the actual encrypted data. Instead of decrypting and re-encrypting all data, we only:

1. Unwrap the Data Encryption Key (DEK) using the old KEK
2. Re-wrap the same DEK using the new KEK
3. Update the envelope metadata in the database

This approach is:

- Much faster (no data re-encryption)
- More secure (ciphertext never changes)
- Scalable (only metadata updates)
- Safer (less risk of data corruption)

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Re-wrapping Process                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  [Envelope Before]           [Envelope After]               │
│  ┌─────────────────┐         ┌─────────────────┐            │
│  │ ciphertext: ABC │   =>    │ ciphertext: ABC │ (same!)    │
│  │ wrappedDEK1: X  │         │ wrappedDEK1: Y  │ (new!)     │
│  │ wrappedDEK2: Z  │         │ wrappedDEK2: Z  │ (same)     │
│  └─────────────────┘         └─────────────────┘            │
│                                                             │
│  Steps:                                                     │
│  1. Extract wrappedDEK1 (X)                                 │
│  2. Unwrap DEK using KEK1_v1                                │
│  3. Re-wrap DEK using KEK1_v2 → (Y)                         │
│  4. Update envelope metadata                                │
│  5. Save to database                                        │
│                                                             │
└─────npx @rrfo/encryption rewrap-keys────────────────────────┘
```

## Components

### 1. RewrappingService (`src/keyManagement/rewrappingService.ts`)

Core service that handles the re-wrapping logic:

```typescript
const rewrappingService = new RewrappingService();
await rewrappingService.initialize();

// Re-wrap a single document
await rewrappingService.rewrapDocument(
  document,
  "KEK1", // KEK to rotate
  "v1", // Old version
  "v2", // New version
  false // dryRun
);
```

**Key Methods:**

- `rewrapDocument()` - Re-wrap all encrypted fields in a document
- `validateKEKVersion()` - Check if new KEK version is accessible
- `getImpactAnalysis()` - Analyze how many documents will be affected

### 2. CLI Tool (`scripts/rewrapKeys.ts`)

Command-line interface for running re-wrapping jobs:

```bash
# Run against specific collections
npm run rewrap -- \
  --kek KEK1 \
  --from v1 \
  --to v2 \
  --collections "users,documents,profiles" \
  --batch-size 100 \
  --dry-run

# Or omit --collections to process ALL collections (auto-discovered)
npm run rewrap -- \
  --kek KEK1 \
  --from v1 \
  --to v2 \
  --batch-size 100 \
  --dry-run
```

Run directly via npx in a consuming project (recommended):

```bash
# Install-and-run the CLI binary from the package
npx -y @rrfo/encryption rewrap-keys \
  --kek KEK1 \
  --from v1 \
  --to v2 \
  --collections "users,documents,profiles" \
  --batch-size 100 \
  --dry-run

# Process ALL collections (omit --collections)
npx -y @rrfo/encryption rewrap-keys \
  --kek KEK1 \
  --from v1 \
  --to v2 \
  --batch-size 100
```

**Features:**

- Batch processing with configurable size
- Dry-run mode for preview
- Progress reporting
- Error handling and recovery
- Impact analysis before processing

### 3. Kubernetes Job (`k8s/rewrap-job.yaml`)

Production-ready Kubernetes job template:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: kek-rewrap-job-template
spec:
  backoffLimit: 3
  activeDeadlineSeconds: 7200
  # ... configuration
```

**Features:**

- Configurable via environment variables
- Resource limits and security context
- Automatic cleanup after completion
- Service account and RBAC support

### 4. Trigger Script (`scripts/trigger-rewrap.sh`)

Convenient script to trigger rewrapping jobs in Kubernetes:

```bash
./scripts/trigger-rewrap.sh KEK1 v1 v2 "users,documents" 100 --follow
```

## Usage Guide

### Step 1: Generate New KEK

First, generate a new KEK version in 1Password:

```bash
# Generate new keys
npm run generate-keys

# Add KEK1_v2 to 1Password vault with the new key material
```

### Step 2: Validate Setup

Test that the new KEK is accessible:

```bash
# Dry run to validate setup
npm run rewrap -- \
  --kek KEK1 \
  --from v1 \
  --to v2 \
  --collections "users" \
  --batch-size 10 \
  --dry-run
```

### Step 3: Impact Analysis

The tool will show impact analysis:

```
Analyzing impact...
   Total documents: 10000
   Documents with encryption: 8500
   Documents to rewrap: 7200
   Fields to rewrap: 21600
```

### Step 4: Execute Re-wrapping

#### Local Execution

```bash
# Small batch for testing (single collection)
npm run rewrap -- \
  --kek KEK1 \
  --from v1 \
  --to v2 \
  --collections "users" \
  --batch-size 50

# Full re-wrapping across ALL collections (omit --collections)
npm run rewrap -- \
  --kek KEK1 \
  --from v1 \
  --to v2 \
  --batch-size 100
```

#### Kubernetes Execution

```bash
# Deploy the job template first
kubectl apply -f k8s/rewrap-job.yaml

# Trigger the job
./scripts/trigger-rewrap.sh KEK1 v1 v2 "users,documents,profiles" 100

# Follow the logs
./scripts/trigger-rewrap.sh KEK1 v1 v2 "users,documents,profiles" 100 --follow

# Monitor progress
kubectl get job rewrap-kek1-v1-to-v2-1234567890
kubectl logs job/rewrap-kek1-v1-to-v2-1234567890
```

## CLI Reference

### npm run rewrap

```bash
npm run rewrap -- [options]

Required Options:
  --kek <kek>              KEK to rotate (KEK1 or KEK2)
  --from <version>         Old KEK version (e.g., v1)
  --to <version>           New KEK version (e.g., v2)

Optional:
  --collections <list>     Comma-separated collection names (omit to process all collections)
  --batch-size <size>      Batch size for processing [default: 100]
  --dry-run               Preview changes without applying them
  --mongodb-uri <uri>     MongoDB connection string
```

### trigger-rewrap.sh

```bash
./scripts/trigger-rewrap.sh [KEK] [FROM] [TO] [COLLECTIONS] [BATCH_SIZE] [OPTIONS]

Arguments:
  KEK              KEK to rotate [default: KEK1]
  FROM_VERSION     Old KEK version [default: v1]
  TO_VERSION       New KEK version [default: v2]
  COLLECTIONS      Collections to process [default: users,documents,profiles]
  BATCH_SIZE       Batch size [default: 100]

Options:
  --dry-run        Preview mode
  --wait           Wait for completion
  --follow, -f     Follow logs
  --namespace, -n  Kubernetes namespace
  --help, -h       Show help
```

## Best Practices

### 1. Always Dry Run First

```bash
# Test with dry run
npm run rewrap -- --kek KEK1 --from v1 --to v2 --collections "users" --dry-run
```

### 2. Start Small

```bash
# Test with one collection and small batch
npm run rewrap -- --kek KEK1 --from v1 --to v2 --collections "users" --batch-size 10
```

### 3. Monitor Progress

```bash
# Use follow mode to watch progress
./scripts/trigger-rewrap.sh KEK1 v1 v2 "users" 50 --follow
```

### 4. Backup Before Major Operations

```bash
# Take database backup before large rewrapping operations
mongodump --db your-database --out backup-before-rewrap-$(date +%Y%m%d)
```

### 5. Validate After Completion

```bash
# Test decryption after rewrapping
npm test -- --testNamePattern="encryption"
```

## Error Handling

### Common Errors

1. KEK Not Found

   ```
    Error: KEK KEK1 version v2 is not accessible
   ```

   Solution: Ensure the new KEK exists in 1Password

2. MongoDB Connection Failed

   ```
    Error: Cannot connect to MongoDB
   ```

   Solution: Check `MONGODB_URI` environment variable

3. Document Lock Errors

   ```
    Failed to save document: VersionError
   ```

   Solution: Reduce batch size to minimize contention

4. Memory Issues
   ```
    Out of memory
   ```
   Solution: Reduce batch size or increase pod memory limits

### Recovery

If a job fails partway through:

1. **Check logs** for the last successful batch
2. **Identify failed documents** from error messages
3. **Re-run with adjusted parameters**:
   ```bash
   # Skip processed documents by adjusting collections
   npm run rewrap -- --kek KEK1 --from v1 --to v2 --collections "remaining_collection"
   ```

## Monitoring

### Progress Tracking

The rewrapping job provides detailed progress information:

```
Processing collection: users
   Analyzing impact...
   Total documents: 5000
   Documents with encryption: 4500
   Documents to rewrap: 3600
   Fields to rewrap: 10800

   Processing batch 1 (documents 1-100)...
   Progress: 2.8% (95 success, 5 failed)

   Processing batch 2 (documents 101-200)...
   Progress: 5.6% (190 success, 10 failed)
```

## Troubleshooting

### Debug Mode

Enable debug logging:

```bash
LOG_LEVEL=debug npm run rewrap -- --kek KEK1 --from v1 --to v2 --collections "users" --dry-run
```

### Manual Verification

Check a document manually:

```javascript
// In MongoDB shell
db.users.findOne({}, { _encryption: 1 });

// Should show KEK version v2 in wrappedDEK1.kekVersion
```

### Recovery Commands

```bash
# List all rewrapping jobs
kubectl get jobs -l app=encryption-rewrap

# Get job logs
kubectl logs job/rewrap-kek1-v1-to-v2-1234567890

# Clean up failed jobs
kubectl delete jobs -l app=encryption-rewrap
```

## Migration Checklist

- [ ] Generate new KEK in 1Password
- [ ] Test new KEK accessibility
- [ ] Run impact analysis
- [ ] Perform dry run on test data
- [ ] Take database backup
- [ ] Execute rewrapping (start with small batch)
- [ ] Verify data decryption works
- [ ] Run full rewrapping
- [ ] Update application to use new KEK version
- [ ] Remove old KEK (after verification period)
- [ ] Clean up completed jobs

## 1Password Integration Notes

This package uses the official 1Password SDKs:

- Connect Server: `@1password/connect` (requires `OP_CONNECT_HOST`, `OP_CONNECT_TOKEN`)
- Service Account (Cloud): `@1password/sdk` (requires `OP_SERVICE_ACCOUNT_TOKEN`)

Selection order at runtime:

1. `USE_ENV_KEYS=true` → use env KEKs (development/testing)
2. Connect Server variables present → use Connect SDK
3. Service Account token present → use SDK
