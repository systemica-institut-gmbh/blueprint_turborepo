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
# Stage 3: Builder (Install & Build)
##############################
FROM base AS builder

RUN bun add -g turbo

# Copy pruned package.json files
COPY --from=prepare /app/out/json/ .
COPY --from=prepare /app/out/bun.lock ./bun.lock

# Install ALL dependencies (including dev deps for building)
RUN bun install --frozen-lockfile

# Copy pruned source code
COPY --from=prepare /app/out/full/ .

# Build everything using turbo
RUN turbo run build --filter=api...


##############################
# Stage 4: Runner (Production Image)
##############################
FROM oven/bun:1.2.17-alpine AS runner

WORKDIR /app

# Create non-root user
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 bunuser

# Copy package.json for workspace structure
COPY --from=builder --chown=bunuser:nodejs /app/package.json ./package.json

# Copy node_modules from builder (includes all dependencies)
COPY --from=builder --chown=bunuser:nodejs /app/node_modules ./node_modules

# Copy workspace packages (excluding their node_modules directories)
COPY --from=builder --chown=bunuser:nodejs /app/packages ./packages
# Remove any package-level node_modules that might interfere with resolution
RUN find ./packages -type d -name "node_modules" -exec rm -rf {} + 2>/dev/null || true

# Copy the built API application
COPY --from=builder --chown=bunuser:nodejs /app/apps/demo/backend/dist ./apps/demo/backend/dist
COPY --from=builder --chown=bunuser:nodejs /app/apps/demo/backend/package.json ./apps/demo/backend/package.json

USER bunuser

EXPOSE 4000
ENV NODE_ENV=production

# Run the compiled JavaScript
CMD ["bun", "run", "apps/demo/backend/dist/index.js"]
