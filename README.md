# Blueprint Turborepo Setup

Quick setup guide for the Blueprint Turborepo project.

## Prerequisites

Install these first:

- **Bun**: `curl -fsSL https://bun.sh/install | bash`
- **Docker Desktop**:
  [Download here](https://www.docker.com/products/docker-desktop/)
- **Git**: [Download here](https://git-scm.com/downloads)

## Quick Start

```bash
# 1. Clone and enter project
git clone https://gitlab.rrfo.de/rrfoorg/dev/blueprint/blueprint_turborepo.git
cd blueprint_turborepo

# 2. Install dependencies
bun install

# 3. Start infrastructure (MongoDB + Redis)
docker compose -f apps/demo/infra/compose.yaml up -d

# 4. Create environment files (see below)
# 5. Start the API
cd apps/demo/backend && bun run dev
```

✅ **API runs at**: `http://localhost:3000` | **Docs**:
`http://localhost:3000/docs`

## Tech Stack

- **Runtime**: Bun
- **API**: Hono + TypeScript
- **Database**: MongoDB + Mongoose
- **Cache**: Redis (Dragonfly)
- **Validation**: Zod + OpenAPI

## Environment Setup

Create these files:

**`apps/demo/.env.<development/staging/production`** (Cluster-wide settings)
**`apps/demo/backend/.env.<development/staging/production`** (Backend overrides)

You can copy `.env.example.<development/staging/production`.

## Common Commands

```bash
# Development
bun run dev              # Start all dev servers
cd apps/demo/backend && bun run dev    # Backend only

# Infrastructure
docker compose -f apps/demo/infra/compose.yaml up -d    # Start
docker compose -f apps/demo/infra/compose.yaml down     # Stop

# Build & Test
bun run build           # Build all
bun run lint            # Lint code
bun run test            # Run tests

# Versioning
task version:bump:patch              # Bump all packages patch version
task version:bump:minor              # Bump all packages minor version
task version:bump:major              # Bump all packages major version
task version:bump:patch SCOPE=apps/demo  # Bump demo app cluster
```

## Verify Setup

```bash
# Check services
docker exec mongodb1 mongosh --eval "rs.status()" --quiet
docker exec dragonfly redis-cli ping

# Test API
curl http://localhost:3000/health
```

## Troubleshooting

**Port conflicts:**

```bash
lsof -i :3000        # Check what's using port
kill -9 <PID>        # Kill the process
```

**MongoDB issues:**

```bash
docker compose -f apps/demo/infra/compose.yaml restart mongodb1
docker compose -f apps/demo/infra/compose.yaml logs mongodb1
```

**Bun issues:**

```bash
rm -rf node_modules bun.lock && bun install
```

**Docker permissions (Linux):**

```bash
sudo usermod -aG docker $USER && newgrp docker
```

## Project Structure

```
apps/demo/backend/   # Demo backend (Bun + Hono)
apps/demo/frontend/  # Demo frontend (Next.js)
apps/demo/worker/    # Demo worker (Bun)
packages/auth/       # Authentication
packages/users/      # User management
packages/shared/     # Shared utilities
```

**Explore:** `http://localhost:3000/docs` for API documentation

## Versioning

**Strategy:** Shared packages use single version, apps version independently.

**Format:** `MAJOR.MINOR.PATCH` (SemVer)

- **PATCH** (0.1.0 → 0.1.1): Bug fixes
- **MINOR** (0.1.0 → 0.2.0): New features
- **MAJOR** (0.1.0 → 1.0.0): Breaking changes

**Bump all packages (automated - updates all packages/\*/package.json):**

```bash
task version:bump:patch              # Bumps ALL packages at once
task version:bump:minor              # Bumps ALL packages at once
task version:bump:major              # Bumps ALL packages at once
```

**Bump specific app:**

```bash
task version:bump:patch SCOPE=apps/demo
task version:bump:minor SCOPE=apps/demo
task version:bump:major SCOPE=apps/demo
```

**After bumping:**

```bash
git commit -m "chore: bump packages to v0.1.1"
git tag packages/v0.1.1              # or apps/<app>/v0.1.1
git push origin main && git push origin packages/v0.1.1
```

**Git tags:**

- Packages: `packages/v0.1.0`
- Apps: `apps/<app-name>/v0.1.0`
