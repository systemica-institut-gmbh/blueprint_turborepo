# @repo/cookies

Cookie consent management package for the Blueprint Turborepo application. This
package provides comprehensive cookie consent functionality including consent
tracking, preference management, and compliance features.

## Installation


```json
{
  "dependencies": {
    "@repo/cookies": "workspace:*"
  }
}
```

## Usage

Import from the main entry point:

```typescript
import {
  registerCookieRoutes,
  getCookiePolicyService,
  setCookieService,
  getUserCookieConsentService,
  deleteCookieService,
  deleteAllCookiesService,
  cookieSchema,
  cookieByNameSchema,
  CookieConsent,
  getConfig,
} from "@repo/cookies";

// Register routes in your Hono app
registerCookieRoutes(app.basePath("/cookies"));

// Or use services directly
const result = await getCookiePolicyService();
```

## Building

This package is precompiled using `tsup` following the Turborepo package guidelines:

```bash
# Build the package
bun run build

# Development mode with watch
bun run dev

# Clean build artifacts
bun run clean

# Type checking
bun run typecheck
```

The package outputs:
- ESM format: `dist/index.js`
- CommonJS format: `dist/index.cjs`
- TypeScript declarations: `dist/index.d.ts`

## Purpose

This package handles cookie consent management and provides:

- Cookie consent tracking and storage
- User preference management for different cookie categories
- Consent versioning for policy updates
- Essential and external cookie categorization
- Compliance with privacy regulations (GDPR, CCPA, etc.)
- Integration with user management system

## Structure

```
src/
├── configs/          # Cookie management configuration
│   └── cookieConfig.ts   # Cookie configuration and settings
├── interfaces/       # TypeScript interfaces and types
│   ├── cookie.ts         # Cookie-related interfaces
│   └── cookieConsent.ts  # Cookie consent interfaces
├── models/           # Mongoose schemas for cookie data
│   └── CookieConsent.ts  # Cookie consent tracking model
├── routes/           # API route handlers
│   └── registerCookie.ts # Cookie consent route registration
├── schemas/          # Zod validation schemas
│   └── schema.ts         # Cookie consent validation schemas
├── services/         # Business logic services
│   └── service.ts        # Cookie consent management services
└── index.ts          # Main entry point (re-exports all exports)
```

## Exports

All functionality is exported from the main entry point:

- **Routes**: `registerCookieRoutes`
- **Services**: `getCookiePolicyService`, `setCookieService`, `getUserCookieConsentService`, `deleteCookieService`, `deleteAllCookiesService`
- **Schemas**: `cookieSchema`, `cookieByNameSchema`, `CookiePayload`, `CookieByNamePayload`
- **Models**: `CookieConsent`
- **Config**: `getConfig`, cookie configuration types
- **Interfaces**: Cookie and consent-related TypeScript types

## Key Features

- **Consent Tracking**: Track user consent for different cookie categories
- **Category Management**: Separate handling for essential and external cookies
- **Version Control**: Track consent versions for policy updates
- **Source Tracking**: Record how consent was obtained (manual, default,
  imported, migrated)
- **Auto-Timestamps**: Automatic tracking of consent and update timestamps
- **User Association**: Link consent preferences to specific users

## Cookie Categories

### Essential Cookies

Always required cookies that cannot be declined:

- Session management
- Security features
- Basic functionality
- Authentication state

### External Cookies

Optional cookies that require user consent:

- **Analytics**: Website usage tracking
- **Marketing**: Personalized advertising
- **Social Media**: Social platform integration
- **Advertising**: Targeted advertisements
- **Performance**: Performance monitoring

## Consent Sources

Track how consent was obtained:

- **manual**: User actively made choices through UI
- **default**: Default settings applied
- **imported**: Imported from another system
- **migrated**: Migrated from previous version

## Environment Variables

No specific environment variables required. Uses standard MongoDB connection
from `@repo/shared`.

## Dependencies

This package relies on:

- `@repo/hono` - Hono framework utilities and types
- `@repo/ui` - UI components (workspace)
- `@repo/design-system` - Design system (workspace)
- `mongoose` - MongoDB object modeling
- `zod` - Runtime type validation
- `hono` - Web framework for route handling (peer dependency)

## Development

### Testing

```bash
bun test
```

### Code Quality

```bash
# Format code
bun run format

# Check formatting
bun run format:check
```

## Package Configuration

This package follows the Turborepo package guidelines:
- Single entry point: `src/index.ts`
- Precompiled outputs in `dist/`
- ESM and CommonJS support
- Full TypeScript declarations
- Tree-shakeable with `sideEffects: false`
