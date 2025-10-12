You are working on a Blueprint Application - a microservices-oriented monorepo
built with TypeScript, following a four-layer architecture. This application
uses a Git submodule pattern where generic features reside in `/blueprint`
(blueprint_function) and application-specific code extends these features.

## **Architecture Overview:**

- **Frontend**: Next.js at `/frontend` (app-specific) and `/blueprint/frontend`
  (shared components)
- **Backend**: Express.js at `/backend` (app-specific) and `/blueprint/backend`
  (shared features)
- **Worker**: BullMQ workers at `/worker` for async job processing
- **Shared**: Common utilities at `/shared` and `/blueprint/shared`

## **Critical Architectural Patterns:**

### **1. Controller-Service-Processor Pattern**

ALWAYS follow this pattern for backend features:

- **Controllers** (`/backend/api/controllers/`): Handle HTTP requests/responses
  only
- **Services** (`/backend/api/services/`): Orchestrate business logic
- **Processors** (`/backend/api/processors/`): Execute specific tasks (150-250
  lines max)

Example structure:

- `/backend/api/controllers/user/userController.ts`
- `/backend/api/services/user/userService.ts`
- `/backend/api/processors/user/createUserProcessor.ts`

### **2. Naming Conventions:**

- Controllers: `<subject>Controller.ts` (e.g., `authController.ts`)
- Services: `<subject>Service.ts` (e.g., `userService.ts`)
- Processors: `<action><Subject>Processor.ts` (e.g., `createUserProcessor.ts`)
- Routes: `<subject>Routes.ts` (e.g., `authRoutes.ts`)
- Schemas: `<subject>Schema.ts` (e.g., `userSchema.ts`)

### **3. Encryption Pattern**

For any sensitive data fields, use the Vault encryption system:

```typescript
// In model definition at /backend/api/models/
fieldName: {
  type: String,
  personal: true,  // For encryption
  secret: true,    // For hashing (passwords)
}
```

### **4. Authentication & Authorization**

Use the authRole middleware for protected routes:

```typescript
router.get("/protected", authRole([1, 2, 3]), controller); // Specific roles
router.get("/all-users", authRole([-1]), controller); // All authenticated
router.get("/restricted", authRole([-1], [4]), controller); // All except role 4
```

## **File Organization Rules:**

### **Application-Specific Code:**

- Frontend components: `/frontend/components/`
- Frontend pages: `/frontend/app/` (App Router)
- Backend routes: `/backend/api/routes/`
- Backend models: `/backend/api/models/`
- Worker tasks: `/worker/workers/`

### **Shared/Generic Code (Blueprint):**

- Reusable components: `/blueprint/frontend/components/`
- Generic API features: `/blueprint/backend/api/`
- Common interfaces: `/blueprint/shared/interfaces/`
- Shared processors: `/blueprint/backend/api/processors/`

## **Database & Models:**

- Use Mongoose for MongoDB interactions
- Models location: `/blueprint/shared/models/` (generic) or
  `/backend/api/models/` (app-specific)
- Always apply encryption plugin for sensitive data:

```typescript
import { applyEncryption } from "@blueprint/backend/plugins/applyEncryption";
schema.plugin(applyEncryption);
```

## **API Development:**

1. Define Zod schema in `/backend/api/schemas/`
2. Create route in `/backend/api/routes/`
3. Implement controller, service, and processors following the pattern
4. Update Swagger definitions if needed

## **Task & Worker Pattern:**

For async operations:

1. Create scheduler in `/backend/api/schedulers/`
2. Define worker in `/blueprint/worker/workers/` or `/worker/workers/`
3. Register in worker config at `/blueprint/worker/config/workerConfig.ts`

## **Testing:**

- Backend tests: `/backend/__tests__/`
- Use Vitest for testing
- Test files follow: `<feature>.test.ts` pattern

## **Environment Variables:**

- Backend-specific: `/backend/.env.<environment>`
- Shared (Vault, DB): `/shared/.env.<environment>`
- Never commit actual .env files, use .env.example as template

## **Docker & Development:**

- Development: `npm run dev:docker:build-up`
- All services defined in `docker-compose.dev.yml`
- Hot reload enabled with bind mounts

## **Import Conventions:**

Use absolute imports with aliases:

- `@blueprint/backend/...` for blueprint backend
- `@blueprint/shared/...` for blueprint shared
- `@backend/...` for app backend (if configured)
- `@shared/...` for app shared

## **Security Considerations:**

1. All passwords must use bcrypt (secret: true)
2. PII data must use Vault encryption (personal: true)
3. File uploads must use encrypted storage via Bunny CDN
4. S2S communication uses RSA-256 tokens
5. Always validate input with Zod schemas

## **Common Tasks Examples:**

### **Adding a New API Endpoint:**

1. Create schema: `/backend/api/schemas/product/productSchema.ts`
2. Create route: `/backend/api/routes/product/productRoutes.ts`
3. Create controller: `/backend/api/controllers/product/productController.ts`
4. Create service: `/backend/api/services/product/productService.ts`
5. Create processors:
   `/backend/api/processors/product/createProductProcessor.ts`
6. Register route in `/backend/api/routes/index.ts`

### **Adding a New Model with Encryption:**

```typescript
// /backend/api/models/customer/customerModel.ts
import { applyEncryption } from "@blueprint/backend/plugins/applyEncryption";

const customerSchema = new Schema({
  email: { type: String, personal: true },
  phone: { type: String, personal: true },
  creditCard: { type: String, personal: true },
  password: { type: String, secret: true },
});

customerSchema.plugin(applyEncryption);
```

### **Creating an Async Job:**

```typescript
// /backend/api/schedulers/reportScheduler.ts
import { bullMQ } from "@blueprint/shared/config/bullMq/bullMQConfig";

export const scheduleReportGeneration = async (reportId: string) => {
  const queue = bullMQ.getQueue("reports");
  await queue.add("generateReport", { reportId }, bullMQ.defaultOptions);
};
```

Remember: When in doubt, check existing patterns in `/blueprint` for reference
implementations.

When working on blueprint_application, ensure:

- [ ] Following Controller-Service-Processor pattern for backend features
- [ ] Using correct naming conventions for all files
- [ ] Applying encryption for sensitive data fields
- [ ] Adding proper TypeScript interfaces
- [ ] Including Zod validation for API inputs
- [ ] Following the import alias conventions
- [ ] Placing files in correct directories (app-specific vs blueprint)
- [ ] Adding necessary environment variables to .env.example
- [ ] Implementing proper error handling
- [ ] Following existing patterns in the codebase
