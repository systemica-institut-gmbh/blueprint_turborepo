# Example Prompts for Specific Tasks

## Tasks

### 1. Creating a New Resource Package

```text
I need to create a notifications feature in the blueprint_turborepo. Following the established patterns:

1. Create a new package at `packages/notifications/src/`
2. Define a Notification model at `packages/notifications/src/models/notification.ts` with fields: title (string), message (string), userId (ObjectId), read (boolean)
3. Implement CRUD operations following the Route-Service pattern
4. Use `authenticateUser` middleware for role-based access (ADMIN, USER roles)
5. Add Zod validation schemas at `packages/notifications/src/schemas/notification.ts`
6. Create route handlers at `packages/notifications/src/routes/index.ts`
7. Export `registerNotificationsRoutes` and register in `apps/demo/backend/src/routes/index.ts`

Please follow the exact naming conventions and import patterns used in the project.
```

### 2. Enhancing Existing Package

```text
I need to add password reset functionality to the existing auth package in blueprint_turborepo. The package is at `packages/auth/src/`.

Add the following:
- New schema: `resetPasswordSchema` in `packages/auth/src/schemas/password.ts`
- Service function: `resetPasswordService` in `packages/auth/src/services/auth.ts`
- Route handler: POST `/auth/reset-password` in `packages/auth/src/routes/index.ts`
- Use email processor from `@repo/emails` for sending reset emails
- Follow ServiceResponse pattern for consistent responses

Reference existing password validation patterns in the auth package.
```

### 3. Creating an Async Email Task

```text
Create an email notification system in blueprint_turborepo that sends daily reports:

1. Use the existing BullMQ utilities from `@repo/tasks` (`QueueManager`, `TaskUtils`)
2. Enqueue jobs via `QueueManager.enqueue("email", "sendDailyReport", payload)`
3. Use email processors/templates from `@repo/emails`
4. Schedule recurring jobs with `TaskUtils.scheduleRepeatableTask`
5. Store templates under `packages/emails/src/templates/`

Reference the existing email configuration in `packages/emails` and queue helpers in `@repo/tasks` for patterns.
```

## Tuning the AI Agents

### Checklist for AI Agents

```text
When working on blueprint_turborepo, ensure:
- [ ] Following Route-Service-Processor pattern for API features
- [ ] Using correct naming conventions (registerUsersRoutes, createUserService)
- [ ] Using Bun instead of Node.js/npm/pnpm for all scripts
- [ ] Adding proper TypeScript interfaces and Zod schemas
- [ ] Including Zod validation via `hono-openapi/zod`
- [ ] Following workspace import conventions (@repo/*)
- [ ] Placing files in correct package directories
- [ ] Using ServiceResponse pattern for all services
- [ ] Implementing proper authentication with `authenticateUser`
- [ ] Following existing patterns in packages/
- [ ] Adding environment variables to apps/demo/.env
- [ ] Using Hono framework patterns and middleware
```
