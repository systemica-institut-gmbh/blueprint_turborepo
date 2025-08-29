You are working on a Blueprint Turborepo - a monorepo built with TypeScript, Bun, and Hono following domain-driven design patterns. This application uses a package-based architecture where shared functionality is organized in domain packages.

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
│   ├── users/             # User management
│   ├── products/          # Product management
│   ├── shared/            # Cross-cutting utilities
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

- Services: `<action><Subject>Service` (e.g., `createUserService`, `getAllUsersService`)
- Processors: `<action><Subject>Processor` (e.g., `uploadFileProcessor`, `sendEmailProcessor`)
- Routes: `register<Subject>Routes` (e.g., `registerUsersRoutes`, `registerAuthRoutes`)
- Schemas: `<action><Subject>Schema` (e.g., `createUserSchema`, `getAllUsersSchema`)
- Models: `<Subject>` (e.g., `User`, `Product`, `Client`)

### **4. Authentication & Authorization**

Use the `authenticateUser` middleware from `@repo/auth` for protected routes:

```typescript
import { authenticateUser } from "@repo/auth/middlewares";
import { RoleEnum } from "@repo/shared/enums/roles";

// Specific roles
app.get(
  "/admin",
  authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
  handler
);

// All authenticated users
app.get("/profile", authenticateUser({ roles: [-1] }), handler);

// Optional authentication
app.get("/public", authenticateUser({ allowUnauthenticated: true }), handler);
```

### **5. ServiceResponse Pattern**

All services must return the standardized `ServiceResponse`:

```typescript
import { ServiceResponse } from "@repo/shared/interfaces/http/response";

export async function createUser(
  payload: CreateUserPayload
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

- Main API: `apps/sample/api/src/` (Hono application)
- Infrastructure: `apps/sample/infra/` (Docker compose files)
- Route integration: `apps/sample/api/src/routes/index.ts`

### **Domain Packages:**

- Authentication: `packages/auth/src/` (auth flows, middleware, JWT)
- Users: `packages/users/src/` (user management)
- Products: `packages/products/src/` (product CRUD)
- Clients: `packages/clients/src/` (client management)
- Contact Form: `packages/contact-form/src/` (form submissions)
- File Storage: `packages/file-storage/src/` (file upload/download)

### **Shared Infrastructure:**

- Cross-cutting utilities: `packages/shared/src/`
- Configurations: `packages/shared/src/configs/`
- Templates: `packages/shared/src/templates/`
- Common processors: `packages/shared/src/processors/`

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
5. Register routes in `apps/sample/api/src/routes/index.ts`

## **Task & Worker Pattern:**

For async operations using BullMQ:

1. Use `packages/shared/src/configs/bullMQ/bullMQ.ts` for queue management
2. Worker names defined in `packages/shared/src/constants/worker/index.ts`
3. Processors handle the actual work in `packages/shared/src/processors/`

## **Testing:**

- Package tests: `packages/<resource>/src/__test__/`
- Use Bun test for testing
- Test files follow: `<feature>.test.ts` pattern
- Focus on testing services and processors

## **Environment Variables:**

- Shared config: `apps/sample/.env` (core settings)
- API overrides: `apps/sample/api/.env` (API-specific)
- Environment loading via `@repo/shared/utils/env/loadConfig`
- Never commit actual .env files, use .env.example as template

## **Docker & Development:**

- Development: `docker compose -f apps/sample/infra/compose.yaml up -d`
- Services: MongoDB replica set (3 nodes) + Dragonfly (Redis)
- Hot reload via `bun run dev` with nodemon

## **Import Conventions:**

Use workspace aliases defined in package.json:

- `@repo/auth` for authentication package
- `@repo/users` for user management
- `@repo/shared` for shared utilities
- `@repo/products` for product management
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
7. Register in `apps/sample/api/src/routes/index.ts`

### **Adding a Route Handler:**

```typescript
// packages/users/src/routes/users.ts
import { App } from "@repo/shared/hono/app";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";
import { authenticateUser } from "@repo/auth/middlewares";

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
    }
  );
};
```

### **Creating an Email Job:**

```typescript
// Using BullMQ for async email processing
import { initBullMQ } from "@repo/shared/configs/bullMQ";
import { workerNames } from "@repo/shared/constants/worker";

const bull = initBullMQ();
const emailQueue = bull.getQueue(workerNames.email);

await emailQueue.add("sendWelcomeEmail", { userId: user.id });
```

Remember: When in doubt, check existing patterns in `packages/` for reference implementations.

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
