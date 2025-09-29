# Route – Service – Processor

## TL;DR

- **Route (Hono)**: Defines HTTP endpoints, validates input (Zod via
  `hono-openapi/zod`), calls service, and shapes HTTP response.
- **Service**: Orchestrates business logic and may call one or more processors.
  Returns a standardized `ServiceResponse`.
- **Processor**: Performs a specific IO/integration task (email, storage, PDF,
  etc.). Stateless and testable.

---

## Longer Read

### Service Layer

- **Focus**: Orchestration and Business Logic
- **Definition**: Acts as an intermediary between routes (HTTP layer) and
  processors (infrastructure tasks).
- **Purpose**: Contains business logic, transactions, error handling, and
  invokes processors. Returns a `ServiceResponse` with `status`, optional
  `message`, and payload.
- **Contract**: Services should not throw for expected failures; instead, return
  `{ status, message }` consistently.

### Processor Layer

- **Focus**: Task Execution
- **Definition**: Performs a specific task as directed by the service. Single
  Responsibility Principle.
- **Purpose**: Encapsulates IO/integration (email, storage, Redis, PDF).
  Promotes modularity and reusability.
- **Analogy**: Specialists focusing on concrete tasks, like generating PDFs or
  sending emails.

---

## Routes (Hono)

- Route registrars live in `packages/<resource>/src/routes/*` and expose
  `register<Resource>Routes(app)`
- Validate input with Zod via `hono-openapi/zod` and document via
  `hono-openapi`'s `describeRoute`
- Apply auth via `authenticateUser` (roles with `RoleEnum`), keep handlers thin,
  and delegate to services

### Example (Users)

```ts
// packages/users/src/routes/users.ts
import { describeRoute } from "hono-openapi";
import { validator as zValidator } from "hono-openapi/zod";
import type { App } from "@repo/configs/hono/app";
import { authenticateUser } from "@repo/auth/middlewares";
import { RoleEnum } from "@repo/auth/constants";
import { createUserSchema } from "../schemas/user";
import { createUserService } from "../services/user";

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

---

## Services

- Services live in `packages/<resource>/src/services/*`
- Services return `ServiceResponse` and orchestrate models/processors
- Keep them framework-agnostic (no Hono types or HTTP specifics)

### Correct Service Examples

- `packages/users/src/services/user.ts` ✅: Handles user-related business logic
- `packages/shared/src/processors/pdf/*` orchestrated via a PDF service ✅
- `packages/auth/src/services/auth.ts` ✅: Auth business logic

### Incorrect Service Examples

- `.../services/pdfController.ts` ✘: Incorrect directory (controller concerns)
- `.../services/ServiceEmail.ts` ✘: Incorrect name

---

## Processors

- Named after the operation (verb-based); aim for 150–250 LOC
- Do not call other processors directly; services orchestrate
- Stateless, no hidden side effects, easily testable
- Live under `packages/<resource>/src/processors/*` or
  `packages/shared/src/processors/*`

### Correct Processor Examples

- `packages/shared/src/processors/pdf/renderPdf.ts` ✅
- `packages/shared/src/processors/email/sendEmail.ts` ✅
- `packages/file-storage/src/processors/uploadFile.ts` ✅

### Incorrect Processor Examples

- `…/processors/createPDFProcessor` ✘: Incorrect name and directory
- `…/processors/pdfProcessorCreate` ✘: Incorrect name and directory

---

## Cross-Cutting Conventions

- Input validation: Zod schemas in `packages/<resource>/src/schemas/*`
- Auth: `authenticateUser` with roles from `RoleEnum`
- Responses: `ServiceResponse` from `@repo/shared/interfaces/http/response`
- Env loading: `@repo/utils/env/loadConfig` (shared `.env` first, then app
  overrides)
- Route composition: `apps/sample/api/src/routes/index.ts`

---
