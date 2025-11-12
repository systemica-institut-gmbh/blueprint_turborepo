# Stage 1: Base - Setup base image
FROM oven/bun:1.2.17-alpine AS base

# Update and install dependencies
RUN apk update && apk add --no-cache libc6-compat

WORKDIR /app

# Stage 2: Prepare - Prune the monorepo
FROM base AS prepare

# Install turbo globally (use specific version matching your project)
RUN bun add -g turbo

# Copy the entire monorepo
COPY . .

# Prune the monorepo to only include the api app and its dependencies
# The --docker flag outputs to out/json and out/full for optimal layer caching
RUN turbo prune api --docker

# Stage 3: Builder - Install dependencies and build
FROM base AS builder

# Install turbo globally
RUN bun add -g turbo

# First, copy only the pruned package.json files and lockfile
# This layer is cached unless dependencies change
COPY --from=prepare /app/out/json/ .

# Install dependencies (including devDependencies needed for build)
RUN bun install --frozen-lockfile

# Copy the pruned source code
# This layer is cached unless source code changes
COPY --from=prepare /app/out/full/ .

# Build the project using turbo
# Uncomment and use build args to enable remote caching
# ARG TURBO_TEAM
# ENV TURBO_TEAM=$TURBO_TEAM
# ARG TURBO_TOKEN
# ENV TURBO_TOKEN=$TURBO_TOKEN

RUN turbo run build --filter=api

# Stage 4: Runner - Production image
FROM base AS runner

WORKDIR /app

# Don't run production as root for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 bunuser

# Copy node_modules (needed for dependencies)
COPY --from=builder --chown=bunuser:nodejs /app/node_modules ./node_modules

# Copy built packages from workspace
COPY --from=builder --chown=bunuser:nodejs /app/packages ./packages

# Copy the API application
COPY --from=builder --chown=bunuser:nodejs /app/apps/sample/api/dist ./apps/sample/api/dist
COPY --from=builder --chown=bunuser:nodejs /app/apps/sample/api/package.json ./apps/sample/api/package.json
COPY --from=builder --chown=bunuser:nodejs /app/apps/sample/api/.env ./apps/sample/api/.env

USER bunuser

# Expose port
EXPOSE 4000

# Set environment to production
ENV NODE_ENV=production

# Run the transpiled JavaScript
CMD ["bun", "run", "apps/sample/api/dist/index.js"]
