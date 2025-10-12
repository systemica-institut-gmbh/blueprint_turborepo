FROM oven/bun:latest

WORKDIR /app

# Copy root package files for workspace setup
COPY package.json bun.lock ./
COPY turbo.json ./

# Copy workspace packages
COPY packages/ ./packages/

# Copy worker app
COPY apps/sample/worker/ ./apps/sample/worker/

# Install dependencies
RUN bun install

# Set working directory to worker
WORKDIR /app/apps/sample/worker

# Expose port
EXPOSE 3001

# Start the worker
CMD ["bun", "run", "start"]