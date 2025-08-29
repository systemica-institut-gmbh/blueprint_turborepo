# Example Prompts for Specific Tasks

## Tasks

### 1. Creating a New Feature

```text
I need to create a product management feature in the blueprint_application. Following the established patterns:

1. Create a Product model at `/backend/api/models/product/productModel.ts` with fields: name (string), price (number), description (string, encrypted as personal data)
2. Implement full CRUD operations following the Controller-Service-Processor pattern
3. Use the existing authentication with authRole middleware for admin-only access (role: 1)
4. Add proper Zod validation schemas at `/backend/api/schemas/product/productSchema.ts`
5. Register routes at `/backend/api/routes/product/productRoutes.ts`

Please follow the exact naming conventions and import patterns used in the project.
```

### 2. Adding Encryption to Existing Model

```text
I need to add encryption to the existing Customer model in blueprint_application. The model is at `/backend/api/models/customer/customerModel.ts`.

Apply the encryption plugin and mark these fields:
- `email`: personal data (encrypted, queryable)
- `phoneNumber`: personal data (encrypted, queryable)
- `address`: personal data (encrypted, not queryable)
- `ssn`: personal data (encrypted, not queryable)

Follow the pattern shown in `/blueprint/shared/models/user/userModel.ts` for reference.
```

### 3. Creating an Async Task

```text
Create an email notification system in blueprint_application that sends daily reports:

1. Create a scheduler at `/backend/api/schedulers/dailyReportScheduler.ts`
2. Add a worker at `/worker/workers/report/dailyReportWorker.ts`
3. Register the worker in `/blueprint/worker/config/workerConfig.ts`
4. Use the existing email processor from `/blueprint/shared/processors/email/`
5. Schedule it as a recurring job using BullMQ's cron pattern

Reference the existing email worker at `/blueprint/worker/workers/email/emailWorker.ts` for patterns.
```

## Tuning the AI Agents

### Checklist for AI Agents

```text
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
```
