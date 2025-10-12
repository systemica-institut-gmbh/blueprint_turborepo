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
docker compose -f apps/sample/infra/compose.yaml up -d

# 4. Create environment files (see below)
# 5. Start the API
cd apps/sample/api && bun run dev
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

**`apps/sample/.env.<development/staging/production`** (Core settings)
**`apps/sample/api/.env.<development/staging/production`** (API overrides)

You can copy `.env.example.<development/staging/production`.

## Common Commands

```bash
# Development
bun run dev              # Start all dev servers
cd apps/sample/api && bun run dev    # API only

# Infrastructure
docker compose -f apps/sample/infra/compose.yaml up -d    # Start
docker compose -f apps/sample/infra/compose.yaml down     # Stop

# Build & Test
bun run build           # Build all
bun run lint            # Lint code
bun run test            # Run tests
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
docker compose -f apps/sample/infra/compose.yaml restart mongodb1
docker compose -f apps/sample/infra/compose.yaml logs mongodb1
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
apps/sample/api/     # Main API
packages/auth/       # Authentication
packages/users/      # User management
packages/shared/     # Shared utilities
```

**Explore:** `http://localhost:3000/docs` for API documentation

---

**Questions?** Check package READMEs or API docs at `/docs`
