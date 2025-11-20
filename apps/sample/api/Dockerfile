##############################
# Stage 1: Base
##############################
FROM oven/bun:1.2.17-alpine AS base

RUN apk update && apk add --no-cache libc6-compat
WORKDIR /app


##############################
# Stage 2: Prepare (Turbo Prune)
##############################
FROM base AS prepare

RUN bun add -g turbo

# Copy the entire monorepo
COPY . .

# Produce pruned workspace for 'api'
RUN turbo prune api --docker


##############################
# Stage 3: Install Production Dependencies
##############################
FROM base AS dependencies

# Copy pruned package.json files
COPY --from=prepare /app/out/json/ .
COPY --from=prepare /app/out/bun.lock ./bun.lock

# Install ONLY production dependencies
RUN bun install --production --frozen-lockfile


##############################
# Stage 4: Builder (Install All Dependencies & Build)
##############################
FROM base AS builder

RUN bun add -g turbo

# Copy pruned package.json files
COPY --from=prepare /app/out/json/ .
COPY --from=prepare /app/out/bun.lock ./bun.lock

# Install ALL dependencies (including dev dependencies for building)
RUN bun install --frozen-lockfile

# Copy pruned source code
COPY --from=prepare /app/out/full/ .

# Build all workspace packages and the API
RUN turbo run build --filter=api


##############################
# Stage 5: Runner (Final Minimal Image)
##############################
FROM oven/bun:1.2.17-alpine AS runner

WORKDIR /app

# Create non-root user
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 bunuser

# Copy root package.json (needed for workspace resolution)
COPY --from=builder --chown=bunuser:nodejs /app/package.json ./package.json

# Copy ALL workspace packages (includes src, dist, and package.json)
# Note: Packages point to src/ in their package.json, so we need both src and dist
COPY --from=builder --chown=bunuser:nodejs /app/packages ./packages

# Copy the complete node_modules (includes workspace symlinks AND external packages)
COPY --from=builder --chown=bunuser:nodejs /app/node_modules ./node_modules

# Copy the built API app into apps/sample/api to maintain structure
COPY --from=builder --chown=bunuser:nodejs /app/apps/sample/api/dist ./apps/sample/api/dist
COPY --from=builder --chown=bunuser:nodejs /app/apps/sample/api/package.json ./apps/sample/api/package.json

USER bunuser

EXPOSE 4000
ENV NODE_ENV=production

# Stay in root /app directory where node_modules can be resolved
CMD ["bun", "run", "apps/sample/api/dist/index.js"]
