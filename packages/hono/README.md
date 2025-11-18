# @repo/hono

A pre-configured Hono application instance with TypeScript support for
authentication and session management.

## Overview

This package provides a ready-to-use Hono application with pre-configured
TypeScript types for JWT authentication and session management. It's designed to
be used as a base for building API endpoints across the monorepo.

## Features

- **Pre-configured Hono instance** with TypeScript support
- **JWT authentication** integration with typed variables
- **Session management** with extended session types
- **Type-safe** user and session data
- **Monorepo integration** with shared interfaces

## Installation

Update the `package.json` file with the following:

```json
"dependencies": {
  "@repo/hono": "workspace:*"
}
```

Then, run the following command:

```bash
bun install
```

## Usage

### Basic Setup

```typescript
import { app, type App } from "@repo/hono";

// The app is already configured with TypeScript types
// You can start adding routes immediately
app.get("/", (c) => {
  return c.json({ message: "Hello from Hono!" });
});
```

### Adding Routes

```typescript
import { app } from "@repo/hono";

// Simple GET route
app.get("/api/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

// POST route with JSON body
app.post("/api/users", async (c) => {
  const body = await c.req.json();
  // Process user creation
  return c.json({ success: true, data: body });
});
```

### Using Authentication

The app comes pre-configured with JWT authentication. The user data is available
in the context:

```typescript
import { app } from "@repo/hono";

app.get("/api/profile", (c) => {
  // Access the authenticated user
  const user = c.get("user");

  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  return c.json({ user });
});
```

### Using Sessions

Session data is also available in the context:

```typescript
import { app } from "@repo/hono";

app.get("/api/session", (c) => {
  // Access the session data
  const session = c.get("session");

  return c.json({ session });
});
```

### Creating Route Handlers

You can create reusable route handlers:

```typescript
import { app, type App } from "@repo/hono";

// Define a route handler function
const createUserHandler = (app: App) => {
  app.post("/api/users", async (c) => {
    const body = await c.req.json();
    const user = c.get("user");

    // Your business logic here
    return c.json({ success: true, createdBy: user?.id });
  });
};

// Use the handler
createUserHandler(app);
```

### Middleware Integration

Add custom middleware to the app:

```typescript
import { app } from "@repo/hono";

// CORS middleware
app.use("*", async (c, next) => {
  c.header("Access-Control-Allow-Origin", "*");
  c.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  c.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (c.req.method === "OPTIONS") {
    return c.text("", 200);
  }

  await next();
});

// Logging middleware
app.use("*", async (c, next) => {
  console.log(`${c.req.method} ${c.req.url}`);
  await next();
});
```

## TypeScript Support

The package provides full TypeScript support with pre-configured types:

```typescript
import { app, type App } from "@repo/hono";

// App type includes all the configured variables
type MyApp = App;

// Context includes typed variables
app.get("/api/example", (c) => {
  // c.get("user") is typed as DecodedUser | undefined
  // c.get("session") is typed as Session<ExtendedSession> | undefined
  const user = c.get("user");
  const session = c.get("session");

  return c.json({ user, session });
});
```

## Available Context Variables

- `user`: `DecodedUser | undefined` - Authenticated user data
- `session`: `Session<ExtendedSession> | undefined` - Session data
- JWT variables from `hono/jwt`

## Dependencies

- `hono`: ^4.0.0 - The core Hono framework
- `hono-sessions`: ^0.8.0 - Session management for Hono

## Development

### Building

```bash
bun run build
```

### Development Mode

```bash
bun run dev
```

### Cleaning

```bash
bun run clean
```

## Integration with Other Packages

This package is designed to work seamlessly with other packages in the monorepo:

- `@repo/users` - For user-related types and interfaces
- `@repo/shared` - For shared session interfaces
- `@repo/auth` - For authentication middleware
- `@repo/validation` - For request validation

## Example: Complete API Route

```typescript
import { app } from "@repo/hono";
import { z } from "zod";

// Define validation schema
const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});

app.post("/api/users", async (c) => {
  try {
    // Validate request body
    const body = await c.req.json();
    const validatedData = createUserSchema.parse(body);

    // Get authenticated user
    const currentUser = c.get("user");
    if (!currentUser) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    // Your business logic here
    const newUser = {
      ...validatedData,
      createdBy: currentUser.id,
      createdAt: new Date().toISOString(),
    };

    return c.json({ success: true, user: newUser }, 201);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({ error: "Validation failed", details: error.errors }, 400);
    }

    return c.json({ error: "Internal server error" }, 500);
  }
});
```

## License

This package is part of the monorepo and follows the same license terms.
