# @repo/surveys

Surveys package for the Blueprint Turborepo application. It exposes Hono routes
for managing Surveys, Pages, Areas, and Modules with Zod validation and Mongoose
models. Tests use Bun test and run against a real MongoDB (or in-memory in CI).

## Purpose

This package provides REST-style endpoints and services to:

- Create, read, update, delete Surveys
- Manage Survey Pages and their relationships
- Manage Areas within Pages
- Manage Modules and their items
- Validate requests with Zod (via `hono-openapi/zod`)

## Structure

```
src/
├── configs/                # Local configs (if any)
├── models/                 # Mongoose schemas: Survey, Page, Area, Module, Item
├── routes/                 # Hono routes (registerSurveysRoutes)
├── schemas/                # Zod schemas for routes
├── services/               # Business logic for surveys/pages/areas/modules
└── __tests__/              # Route tests using bun test
```

## Key Features

- Hono-based HTTP routes with `authenticateUser` middleware
- Strong input validation with Zod + `hono-openapi/zod`
- Mongoose models and relations
- Concise Bun test suites for routes (services are exercised with real DB)

## Getting Started

### Install

```bash
bun install
```

### Environment

The package relies on the shared database connector. For tests and local dev you
can use either:

- In-memory replica set (default when `NODE_ENV=test`), or
- A local MongoDB instance

Minimal env for tests:

```env
# When using local Mongo for tests
NODE_ENV=test
DB_URL_DEVELOPMENT=mongodb://localhost:27017/surveys_test
```

The shared connector (`@repo/shared/configs/mongodb`) will pick the correct URL
based on `NODE_ENV`.

### Run (as a library)

This package is consumed by an app/server that mounts the routes:

```ts
import app from "@repo/shared/hono/app";
import { registerSurveysRoutes } from "@repo/surveys/src/routes";

app.route("/surveys", (sub) => registerSurveysRoutes(sub as any));
```

## Routes

Base path assumed: `/surveys`

- `GET /` – List surveys (query: `page`, `limit`)
- `GET /:surveyId` – Get survey by id
- `POST /` – Create survey
- `PATCH /:surveyId` – Update survey
- `DELETE /:surveyId` – Delete survey

Pages:

- `GET /:surveyId/pages` – List pages for a survey (query: `page`, `limit`)
- `GET /:surveyId/pages/:pageId` – Get page by id (body includes `surveyId`,
  `pageId`)
- `POST /:surveyId/pages` – Create page for a survey
- `PATCH /:surveyId/pages/:pageId` – Update a page
- `DELETE /:surveyId/pages/:pageId` – Delete a page

Areas:

- `GET /pages/:pageId/areas` – List areas for a page (query: `page`, `limit`)
- `POST /pages/:pageId/areas` – Create area for a page
- `PATCH /pages/:pageId/areas/:areaId` – Update an area
- `DELETE /pages/:pageId/areas/:areaId` – Delete an area

Modules:

- `GET /modules` – List modules (query: `page`, `limit`, optional `pageId`,
  `areaId`)
- `POST /modules` – Create a module (optional `pageId`/`areaId` to attach)
- `PATCH /modules/:moduleId` – Update a module
- `DELETE /modules/:moduleId` – Delete a module

Note: All routes use `authenticateUser({ roles: [-1] })` by default (any
authenticated user).

## Testing

Run tests for this package only:

```bash
cd packages/surveys
bun test
```

What the tests do:

- Mock only auth middleware
- Use real services & Mongoose models
- Connect to in-memory Mongo in CI, or local Mongo if configured

If you see Redis warnings locally, it’s benign for these tests. To silence,
ensure your Redis is running or stub the related init in shared config.

## Development Tips

- Keep Zod schemas aligned with route expectations (query vs params vs json)
- Prefer validating query for listing endpoints, with defaults and coercion
- Services should be robust: treat pagination values defensively and avoid
  throwing for list endpoints

## Dependencies

- `@repo/shared` – Shared app, DB connector, types
- `hono`, `hono-openapi/zod` – HTTP + validation
- `mongoose` – ODM for MongoDB
- `zod` – Runtime validation
- `bun` – Runtime and test runner
