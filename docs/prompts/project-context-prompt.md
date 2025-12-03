You are working on a Blueprint Turborepo - a monorepo built with TypeScript,
Bun, and Hono following domain-driven design patterns. This application uses a
package-based architecture where shared functionality is organized in domain
packages.

## **Architecture Overview:**

- **Runtime**: Bun (preferred over Node.js/npm/pnpm)
- **API Framework**: Hono with OpenAPI documentation
- **Database**: MongoDB with Mongoose
- **Cache/Queues**: Redis-compatible (Dragonfly) + BullMQ
- **Validation**: Zod + OpenAPI integration
- **Build System**: Turborepo with workspaces

## **Project Structure:**

### **1. Monorepo Layout**

```
├── apps/                    # Applications
│   └── sample/
│       ├── api/            # Main API (Hono + TypeScript)
│       └── infra/          # Docker infrastructure
├── packages/               # Domain packages
│   ├── auth/              # Authentication & authorization
│   ├── users/             # User + UserDetail split
│   ├── tasks/             # BullMQ queues + TaskRunner
│   ├── emails/            # Email templates & delivery
│   ├── hono/              # HTTP types and helpers
│   ├── mongodb/           # Shared Mongoose plugins (e.g., data retention)
│   ├── utils/             # Cross-cutting utilities
│   └── ui/                # React components
└── turbo.json             # Turborepo configuration
```

### **2. Package Architecture Pattern**

ALWAYS follow this pattern for domain packages:

- **Models** (`packages/<resource>/src/models/`): Mongoose schemas and types
- **Schemas** (`packages/<resource>/src/schemas/`): Zod validation schemas
- **Services** (`packages/<resource>/src/services/`): Business logic
- **Routes** (`packages/<resource>/src/routes/`): Hono route handlers
- **Processors** (`packages/<resource>/src/processors/`): External integrations

### **3. Naming Conventions:**

- Services: `<action><Subject>Service` (e.g., `createUserService`,
  `getAllUsersService`)
- Processors: `<action><Subject>Processor` (e.g., `uploadFileProcessor`,
  `sendEmailProcessor`)
- Routes: `register<Subject>Routes` (e.g., `registerUsersRoutes`,
  `registerAuthRoutes`)
- Schemas: `<action><Subject>Schema` (e.g., `createUserSchema`,
  `getAllUsersSchema`)
- Models: `<Subject>` (e.g., `User`, `Product`, `Client`)

### **4. Authentication & Authorization**

Use the `authenticateUser` middleware from `@repo/auth` (root export) for
protected routes:

```typescript
import { authenticateUser, RoleEnum } from "@repo/auth";

// Specific roles
app.get(
  "/admin",
  authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
  handler,
);

// All authenticated users
app.get("/profile", authenticateUser({ roles: [-1] }), handler);

// Optional authentication
app.get("/public", authenticateUser({ allowUnauthenticated: true }), handler);
```

### **5. ServiceResponse Pattern**

All services must return the standardized `ServiceResponse`:

```typescript
import { ServiceResponse } from "@repo/hono";

export async function createUser(
  payload: CreateUserPayload,
): Promise<ServiceResponse> {
  try {
    const user = await User.create(payload);
    return {
      status: 201,
      message: "User created successfully",
      data: user,
    };
  } catch (error) {
    return {
      status: 400,
      message: "Failed to create user",
      error: error.message,
    };
  }
}
```

## **File Organization Rules:**

### **Applications:**

- Main API: `apps/demo/backend/src/` (Hono application)
- Infrastructure: `apps/demo/infra/` (Docker compose files)
- Route integration: `apps/demo/backend/src/routes/index.ts`

### **Domain Packages:**

- Authentication: `packages/auth/src/` (auth flows, middleware, JWT)
- Users: `packages/users/src/` (User/UserDetail split, retention hooks)
- Tasks: `packages/tasks/src/` (BullMQ queues, TaskRunner, FlowManager)
- Emails: `packages/emails/src/` (email templates + processors)
- Utils: `packages/utils/src/` (cross-cutting helpers)
- Hono: `packages/hono/src/` (HTTP types, ServiceResponse, middleware)
- MongoDB: `packages/mongodb/src/` (Mongoose plugins like data retention)

### **Shared Infrastructure:**

- Cross-cutting utilities: `packages/utils/src/`
- HTTP app types/helpers & `ServiceResponse`: `packages/hono/src/`
- Queue orchestration (BullMQ): `packages/tasks/src/`
- MongoDB plugins (data retention, soft delete): `packages/mongodb/src/`
- Templates and emails: `packages/emails/src/`

## **Database & Models:**

- Use Mongoose for MongoDB interactions
- Models location: `packages/<resource>/src/models/` (domain-specific)
- Models are exported as both the Mongoose model and TypeScript type:

```typescript
import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true },
  name: { type: String, required: true },
});

export const User = mongoose.model("User", UserSchema);
export type UserType = mongoose.InferSchemaType<typeof UserSchema>;
```

## **API Development:**

1. Define Zod schema in `packages/<resource>/src/schemas/`
2. Create service in `packages/<resource>/src/services/`
3. Create route handlers in `packages/<resource>/src/routes/`
4. Export route registrar function
5. Register routes in `apps/demo/backend/src/routes/index.ts`

## **Task & Worker Pattern:**

For async operations using BullMQ leverage `@repo/tasks`:

1. Use `QueueManager`/`TaskUtils` from `@repo/tasks` for queue management and scheduling.
2. Register processors via `TaskRunner` in your worker package (`apps/demo/worker`).
3. Reuse processors from domain packages (e.g., `@repo/emails` for email delivery).

## **Testing:**

- Package tests: `packages/<resource>/src/__test__/`
- Use Bun test for testing
- Test files follow: `<feature>.test.ts` pattern
- Focus on testing services and processors

## **Environment Variables:**

- Shared config: `apps/demo/.env` (core settings)
- API overrides: `apps/demo/backend/.env` (API-specific)
- Environment loading via `@repo/utils/env/loadConfig`
- Never commit actual .env files, use .env.example as template

## **Docker & Development:**

- Development: `docker compose -f apps/demo/infra/compose.yaml up -d`
- Services: MongoDB replica set (3 nodes) + Dragonfly (Redis)
- Hot reload via `bun run dev` with nodemon

## **Import Conventions:**

Use workspace aliases defined in package.json:

- `@repo/auth` for authentication package
- `@repo/users` for user management
- `@repo/tasks` for BullMQ queues, runners, and flows
- `@repo/emails` for email templates/processors
- `@repo/mongodb` for shared Mongoose plugins (data retention)
- `@repo/utils` for shared utilities
- `@repo/hono` for app types, middleware, and `ServiceResponse`
- Import from package index.ts for clean public APIs

## **Security Considerations:**

1. Always validate input with Zod schemas via `hono-openapi/zod`
2. Use `authenticateUser` middleware for protected routes
3. Implement Role-Based Access Control (RBAC) with `RoleEnum`
4. File uploads use Bunny CDN storage
5. JWT-based authentication with secure sessions

## **Common Tasks Examples:**

### **Adding a New Resource Package:**

1. Create package: `packages/<resource>/src/`
2. Define model: `packages/<resource>/src/models/<resource>.ts`
3. Create schemas: `packages/<resource>/src/schemas/<resource>.ts`
4. Implement service: `packages/<resource>/src/services/<resource>.ts`
5. Create routes: `packages/<resource>/src/routes/index.ts`
6. Export in package `index.ts`
7. Register in `apps/demo/backend/src/routes/index.ts`

### **Adding a Route Handler:**

```typescript
// packages/users/src/routes/users.ts
import type { App } from "@repo/hono";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";
import { authenticateUser, RoleEnum } from "@repo/auth";

export const registerUsersRoutes = (app: App) => {
  app.post(
    "/",
    describeRoute({ summary: "Create a user" }),
    authenticateUser({ roles: [RoleEnum.ADMIN] }),
    zValidator("json", createUserSchema),
    async (c) => {
      const payload = c.req.valid("json");
      const { status, ...rest } = await createUserService(payload);

      c.status(status);
      return c.json(rest);
    },
  );
};
```

### **Creating an Email Job:**

```typescript
// Using @repo/tasks for async email processing
import { QueueManager } from "@repo/tasks";

await QueueManager.enqueue("email", "sendForgotPasswordEmail", {
  userId: user.id,
  resetToken,
});
```

Remember: When in doubt, check existing patterns in `packages/` for reference
implementations.

When working on blueprint_turborepo, ensure:

- [ ] Following Route-Service-Processor pattern for API features
- [ ] Using correct naming conventions (registerUsersRoutes, createUserService)
- [ ] Using Bun instead of Node.js/npm/pnpm
- [ ] Adding proper TypeScript interfaces and Zod schemas
- [ ] Including Zod validation via `hono-openapi/zod`
- [ ] Following workspace import conventions (@repo/\*)
- [ ] Placing files in correct package directories
- [ ] Using ServiceResponse pattern for all services
- [ ] Implementing proper authentication with `authenticateUser`
- [ ] Following existing patterns in packages/
