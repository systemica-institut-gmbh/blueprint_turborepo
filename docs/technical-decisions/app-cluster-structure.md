## App Cluster Structure & Environment Strategy

### Why change anything?

- Current `apps/*` directories evolved organically: `sample` bundles API + worker + infra, `demo` is a standalone Next.js UI, `psyscreen` only includes an API.
- Env files and Docker assets are inconsistent, which makes scaling to multiple “product clusters” painful.
- We expect 3–10 clusters soon. We need a simple, repeatable pattern before we multiply the mess.

### Goals

1. One canonical layout per “app cluster” (frontend, backend, workers, infra) that can be copy/pasted for new products.
2. Bun runtime for backend/worker services, Next.js for frontend, all following the same folder naming.
3. Minimal `.env` sprawl: one `.env` + `.env.example` per cluster root that every service shares.
4. Clear separation between “shared infra templates” (kept in this repo for local/dev) and GitOps manifests (live in the external GitOps repo).
5. Keep orchestration pragmatic: root `Taskfile.yml` stays the single entry point, clusters expose convenience tasks only.

### Recommended directory layout

```
apps/
  shared/
    infra/
      mongodb/           # Operator templates, Helm notes, docker-compose for local
      redis/
      telemetry/
    README.md
  demo/                  # renamed + merged sample/demo
    .env.example
    .env                 # gitignored; Bun/Next automatically loads it
    taskfile.yml         # optional thin wrapper around root Taskfile
    docker.dev.yml
    docker.staging.yml
    docs/
    frontend/            # Next.js (current apps/demo)
    backend/             # Bun API (migrated from the legacy sample API)
    worker/              # Bun worker (migrated from the legacy sample worker)
    infra/               # cluster-specific compose/K8s assets
  psyscreen/
    .env.example
    backend/             # Bun API (migrated from the legacy psyscreen API)
    frontend/            # placeholder if needed later
    worker/
    infra/
  <future-cluster>/
    ...
```

**Notes**

- Each cluster root is “the app.” Subdirectories stay runtime-specific (`frontend`, `backend`, `worker`, later `cron`, `ingest`, etc.).
- `docs/` under each cluster holds runbooks, onboarding instructions, etc.
- `infra/` is for per-cluster infra (queues, cronjobs, app-specific DB migrations). Shared operators live under `apps/shared/infra`.

### Environment & secrets

- Exactly one `.env` and `.env.example` per cluster root. These list every variable required by all services in that cluster.
- Bun runtime, Next.js, and workers rely on the same `.env`, so no duplicated env files per component.
- For overrides (e.g., worker-only secrets) we can support optional `.env.worker.local`, but default should remain a single `.env`.
- Root-level `.env` should remain minimal; clusters can inherit from it via Task runners if absolutely necessary.

### Shared infra approach

- Add `apps/shared/infra/*` for reusable local/dev assets:
  - Docker Compose templates for Mongo replica set, DragonflyDB, telemetry stack, etc.
  - Operator manifests or Helm values files used as references.
- Production manifests stay in the GitOps repo. We only document and template here so CI/developers can spin things up locally.
- Cluster-level `infra/` directories can import or reference `apps/shared/infra` files to avoid duplication.

### Task orchestration

- Keep the authoritative commands in the root `Taskfile.yml` (e.g., `task app:demo:backend:dev`, `task app:psyscreen:worker:test`).
- Cluster-level `taskfile.yml` files simply `include: ../../Taskfile.yml` and provide human-friendly aliases or documentation.
- Update `turbo.json` filters to reference `apps/<cluster>/<service>` paths so builds/tests remain incremental.

### Turborepo optimization & caching

**Pipeline configuration:**

- Each service (`frontend`, `backend`, `worker`) must be a valid Turborepo workspace with its own `package.json`.
- Update `turbo.json` to properly handle nested app structure:
  ```json
  {
    "tasks": {
      "build": {
        "outputs": [
          ".next/**",
          "!.next/cache/**", // Next.js
          "dist/**" // Bun/tsup
        ],
        "inputs": ["$TURBO_DEFAULT$", ".env*"]
      }
    }
  }
  ```
- Use Turbo filters for cluster-scoped operations: `turbo run build --filter=@repo/demo-frontend --filter=@repo/demo-backend`.

**Caching strategy:**

- **Local caching**: Already enabled by default. Ensure each service's `package.json` has correct `outputs` specified (`.next/**` for Next.js, `dist/**` for Bun builds).
- **GitLab CI caching**: CI should persist `.turbo` cache directory between runs. No remote caching service needed; GitLab's artifact caching is sufficient.
- **Cache invalidation**: Turbo automatically invalidates when inputs change (code, `.env*` files). Cluster-level `.env` changes will correctly invalidate dependent builds.
- **Cache verification**: The `task gate` command builds without cache first (`--force`), then rebuilds with cache to verify cache correctness.

**Parallel execution:**

- Turborepo automatically parallelizes independent tasks. With proper `dependsOn` configuration, builds for `frontend`, `backend`, and `worker` within a cluster can run concurrently.
- Ensure task dependencies are explicit: `"dependsOn": ["^build"]` ensures packages build before apps that depend on them.

### Bun workspace management

**Dependency installation:**

- Use `bun add <package> --cwd apps/<cluster>/<service>` to add dependencies to specific services.
- Keep shared dependencies in root `package.json` using the `catalog:` pattern (already implemented).
- Bun's workspace resolution automatically handles `workspace:*` dependencies between packages and apps.

**Workspace configuration:**

- Current `package.json` workspace pattern `"apps/*"` and `"apps/*/*"` already supports nested structure.
- Each service (`apps/demo/frontend`, `apps/demo/backend`, etc.) must have its own `package.json` with unique `name` (e.g., `@repo/demo-frontend`, `@repo/demo-backend`).

**Runtime compatibility:**

- Bun runtime works seamlessly for backend and worker services.
- Next.js frontend services use Node.js runtime (via Next.js), but Bun can still manage dependencies and run scripts.

### Dependency management

**Centralization:**

- Keep shared dependencies (TypeScript, ESLint, Prettier, testing frameworks) in root `package.json` using the `catalog:` pattern.
- Avoid duplicating common dev dependencies across services; reference from root catalog.
- Use `workspace:*` for internal package dependencies (`@repo/utils`, `@repo/validation`, etc.).

**Workspace dependencies:**

- Each service (`apps/demo/frontend`, `apps/demo/backend`) should list only its runtime-specific dependencies.
- Bun's workspace hoisting automatically resolves shared dependencies from root.

**Regular audits:**

- Periodically review and prune unused dependencies to keep the monorepo lean.
- Use `bun pm ls` to analyze dependency trees and identify duplicates.

### Versioning strategy

**Package versioning:**

- All packages in `packages/*` share a single version number (e.g., `1.2.3`).
- When bumping packages, all packages are bumped together: `task version:bump:patch SCOPE=packages`.
- This ensures consistency across the shared library ecosystem.

**App cluster versioning:**

- Each app cluster (`apps/demo`, `apps/psyscreen`, etc.) shares a single version across all its services.
- All services within a cluster (`frontend`, `backend`, `worker`) must have the same version in their `package.json`.
- Bump cluster versions independently: `task version:bump:patch SCOPE=apps/demo`.
- The `bump-version.sh` script handles cluster-level versioning by updating all `package.json` files within the cluster directory.

**Version bump script:**

- Updated `scripts/bump-version.sh` supports:
  - `packages` scope: bumps all packages together
  - `apps/<cluster>` scope: bumps all services within that cluster together
- Example: `./scripts/bump-version.sh patch apps/demo` updates `apps/demo/frontend/package.json`, `apps/demo/backend/package.json`, and `apps/demo/worker/package.json` to the same new version.

### Environment variable handling

**Turborepo integration:**

- Turbo's `inputs` configuration already includes `.env*` files, ensuring builds invalidate when env vars change.
- Cluster-level `.env` files are automatically tracked by Turbo for cache invalidation.

**Bun automatic loading:**

- Bun automatically loads `.env` files from the current working directory and parent directories.
- Services running from `apps/demo/backend` (or any cluster service) automatically load `apps/<cluster>/.env`.
- No need for explicit `dotenv` imports in Bun services.
- When running package builds/tests, invoke them from the target cluster so they inherit that cluster’s `.env` (e.g., `cd apps/demo && bunx turbo run build --filter=@repo/utils`). Avoid adding a repo-root `.env`.

**Next.js environment variables:**

- Next.js requires `NEXT_PUBLIC_*` prefix for client-side variables.
- Next.js automatically loads `.env*` files from the project root (`apps/demo/frontend/.env.local`, `apps/demo/.env`, etc.).
- Document in cluster README which variables are public vs. server-only.

### Migration outline

1. **Inventory** the existing assets in the legacy sample app, `apps/demo`, and `apps/psyscreen`.
2. **Scaffold** `apps/demo/{frontend,backend,worker,infra}`.
   - Move the existing Next.js demo → `apps/demo/frontend`.
   - Move the legacy sample API → `apps/demo/backend`.
   - Move the legacy sample worker → `apps/demo/worker`.
   - Move the sample Docker + infra assets → `apps/demo/infra/` (adjust paths inside files).
   - Consolidate env variables into `apps/demo/.env.example`.
   - Ensure each service has its own `package.json` with unique name (e.g., `@repo/demo-frontend`).
3. **Restructure `psyscreen`** similarly: current API → `backend`, add placeholders for frontend/worker if planned.
4. **Create `apps/shared/infra`** with Mongo/Dragonfly/local-telemetry templates (single replica is enough for local dev).
5. **Update tooling**:
   - `Taskfile.yml` commands to respect new paths; add cluster-aware helpers.
   - `turbo.json` pipeline scopes (build/test/lint) to include `apps/demo/**`, `apps/psyscreen/**`, etc.
   - Ensure `turbo.json` outputs are correctly configured for each service type (`.next/**` for Next.js, `dist/**` for Bun).
   - Update `package.json` workspace patterns if needed (already supports `apps/*/*`).
   - Docker compose references and CI scripts that assume old directories.
6. **Optimize caching**:
   - Verify Turbo cache outputs are correct for each service.
   - Ensure GitLab CI persists `.turbo` cache directory between runs.
   - Test cache invalidation when env vars change.
   - Use `task gate` to verify builds work both with and without cache.
7. **Documentation**: README per cluster describing services, env vars, how to run locally, and how shared infra fits in.
8. **Verification**: run `task ci:qa`, `task test:all`, and cluster-specific smoke builds to ensure nothing broke.

### CI/CD optimizations

**Incremental builds:**

- Turborepo's filtering (`--filter`) ensures only changed services rebuild.
- CI pipelines should use Turbo filters to build/test only affected clusters: `turbo run build --filter=@repo/demo-*`.

**Cache strategies:**

- **Local cache**: Already enabled; CI should persist `.turbo` directory between runs.
- **GitLab CI caching**: Use GitLab's built-in cache mechanism to persist `.turbo` cache and `node_modules` between CI jobs.
- **Dependency caching**: Cache `node_modules` and Bun's lockfile (`bun.lockb`) in CI to speed up installs.
- **Cache verification**: Run `task gate` in CI to ensure builds work correctly both with and without cache.

**Parallel jobs:**

- CI can run independent clusters in parallel (e.g., build `demo` and `psyscreen` simultaneously).
- Use Turbo's `--parallel` flag to maximize CPU utilization.

**Environment variables in CI:**

- CI should inject cluster-specific env vars from secrets manager (Vault, GitLab CI variables).
- Use `.env.example` as documentation for required variables.
- Turbo's `inputs` configuration ensures env changes invalidate caches correctly.

### Open questions / decisions

- **How many shared services?** For now we expect Mongo/Percona operator and DragonflyDB. Add telemetry/logging later if needed.
- **GitOps scope:** Continue storing production manifests in the GitOps repo; this repo only keeps local/dev templates.
- **Secrets tooling:** Decide if `.env` values are synced via Vault/SOPS for CI. The layout supports either approach.
- **Versioning strategy:** All packages share a single version (bumped together). Each app cluster also shares a single version across all its services (frontend, backend, worker). The `bump-version.sh` script handles both patterns.

### Next steps

1. Finalize this proposal.
2. Create detailed migration tickets per cluster (starting with demo).
3. Implement moves + tooling updates incrementally, verifying CI after each cluster.
