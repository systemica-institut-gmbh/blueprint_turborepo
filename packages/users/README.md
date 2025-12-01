# @repo/users

User management package for the Blueprint Turborepo application. This package
provides comprehensive user identity and profile management with automatic
cipher generation, data retention policies, and integration with authentication
and authorization systems.

## Purpose

This package handles user identity (`User`) and profile data (`UserDetails`)
separation, providing:

- **User Identity Management**: Core user account data (email, type, role,
  cipher)
- **User Profile Management**: Extended user details (names, address, phone,
  custom fields)
- **Automatic Cipher Generation**: Unique user identification based on personal
  data
- **Data Retention**: Soft delete, archive, and restore functionality via
  `@repo/mongodb` plugin
- **Type Synchronization**: Automatic sync of `User.type` to `UserDetails.type`
- **Cascade Operations**: Automatic status updates to `UserDetails` when `User`
  status changes
- **Integration**: Seamless integration with authentication and authorization
  systems

## Architecture

The package follows a clear separation of concerns:

- **`User`**: Minimal identity surface (`id`, `cipher`, `email`, `type`, `role`)
- **`UserDetails`**: Profile data (names, address, phone, website, avatar,
  customFields)
- **Type Denormalization**: `UserDetails.type` is denormalized from `User.type`
  for query performance

## Structure

```
src/
├── interfaces/       # TypeScript interfaces and types
│   └── decoded.ts       # Decoded token interfaces
├── models/           # Mongoose schemas for user data
│   ├── user.ts          # Main user model with cipher generation
│   └── userDetails.ts   # Extended user details and information
├── routes/           # API route handlers
│   └── users.ts         # User route registration and handlers
├── schemas/          # Zod validation schemas
│   └── user.ts          # User request/response validation
├── services/         # Business logic services
│   └── user.ts          # User management services
└── utils/            # User-related utilities
    └── buildUserDetail.ts  # Helper to build UserDetails objects
```

## Key Features

### Automatic Cipher Generation

Each user gets a unique cipher based on personal data:

1. **Base Cipher**: Generated from first name (1 char) + last name (2 chars) +
   birth year (2 digits)
   - Example: John Doe born 1990 → "JOD90"

2. **Collision Resolution**: If cipher exists, append incremental suffix
   - "JOD90A", "JOD90B", "JOD90C", etc.

3. **Automatic Generation**: Cipher created during user save or manually via
   `generateCipher()`

### Data Retention

The package uses `@repo/mongodb`'s `dataRetentionPlugin` for standardized
lifecycle management:

- **Status Field**: `active`, `archived`, or `deleted`
- **Soft Delete**: `softDelete(actorId?)` method marks user as deleted
- **Archive**: `archive(actorId?)` method marks user as archived
- **Restore**: `restore(actorId?)` method restores user to active status
- **Cascade**: Status changes automatically cascade to `UserDetails`

### Type Synchronization

The `User.type` field is automatically synchronized to `UserDetails.type`:

- Updated via Mongoose hooks when `User.type` changes
- Denormalized for query performance
- Never accepts `type` as input in `UserDetails` - always derived from `User`

### Profile Data Management

All profile data lives exclusively in `UserDetails`:

- **Person Fields**: `firstName`, `lastName`, `title`, `taxId`, `dob`
- **Company Fields**: `companyName`, `legalName`, `vatId`
- **Shared Fields**: `phone`, `website`, `avatar`, `address`, `customFields`
- **Search**: User search queries `UserDetails` for name/company matching

### Helper Utilities

#### `buildUserDetail`

A utility function to construct `UserDetails` objects:

```typescript
import { buildUserDetail } from "@repo/users";

const userDetail = buildUserDetail(user, {
  firstName: "John",
  lastName: "Doe",
  phone: "+1234567890",
  customFields: { customKey: "value" },
});
// Automatically sets: user, type, and normalizes customFields
```

## API Routes

- `GET /` - Get all users (with pagination, search, status filter)
- `GET /:id` - Get user by ID
- `PATCH /details` - Update user details (with avatar upload)
- `PATCH /details/json` - Update user details (JSON, no avatar)
- `DELETE /:id` - Soft delete user (toggles delete/restore)
- `PATCH /:userId/lock` - Lock/unlock user account
- `POST /:userId/send-email` - Send email to user

## Usage

### Basic Usage

```typescript
import { User, UserDetails, buildUserDetail } from "@repo/users";

// Create a user
const user = await User.create({
  email: "user@example.com",
  type: "person",
  role: roleId,
});

// Create user details
const userDetails = await UserDetails.create(
  buildUserDetail(user, {
    firstName: "John",
    lastName: "Doe",
    phone: "+1234567890",
    address: {
      streetAndHouseNumber: "123 Main St",
      postcode: "12345",
      city: "New York",
      country: "USA",
    },
  }),
);
```

### Searching Users

```typescript
import { getAllUsersService } from "@repo/users";

const result = await getAllUsersService({
  page: 1,
  limit: 10,
  search: "John", // Searches email, firstName, lastName, companyName
  status: "active", // Optional: "active" | "archived" | "deleted"
});
```

### Soft Delete

```typescript
import { User } from "@repo/users";

const user = await User.findById(userId);
await user.softDelete(actorId); // Cascades to UserDetails
```

## Environment Variables

No specific environment variables required. Uses:

- Standard MongoDB connection (configured via `@repo/mongodb`)
- File storage via `@repo/files` for avatar uploads

## Dependencies

This package relies on:

- `@repo/mongodb` - Data retention plugin and MongoDB utilities
- `@repo/auth` - Authentication models and middleware
- `@repo/files` - File management for avatar uploads
- `@repo/hono` - Web framework for route handling
- `mongoose` - MongoDB object modeling
- `zod` - Runtime type validation

## Build

The package is built as ESM-only with TypeScript declarations. The build process
automatically runs formatting checks, linting, and type checking before
building:

```bash
npm run build
```

Outputs:

- `dist/index.js` - ESM bundle
- `dist/index.d.ts` - TypeScript declarations
- Source maps for debugging

### Development Scripts

```bash
# Format code
npm run format

# Check formatting
npm run format:check

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Type check without building
npm run type-check

# Build package
npm run build

# Run tests
npm run test
```

**Note:** The `build` task in Turborepo automatically runs `lint`,
`check-types`, and `format:check` before building, ensuring code quality and
formatting consistency.

## Testing

The package includes comprehensive test coverage using Bun's native test runner:

```bash
# Run all tests
bun test

# Run specific test files
bun test __tests__/buildUserDetail.test.ts
bun test __tests__/user.model.test.ts
bun test __tests__/userDetails.model.test.ts
```

### Test Coverage

- **buildUserDetail Utility**: Tests for user detail construction, custom fields
  handling, and type synchronization
- **User Model**: Tests for user creation, validation, type syncing, status
  cascading, and data retention plugin methods
- **UserDetails Model**: Tests for profile data storage, type syncing,
  person/company fields, custom fields, and data retention

### Test Structure

```
__tests__/
├── buildUserDetail.test.ts      # Utility function tests
├── user.model.test.ts           # User model tests
└── userDetails.model.test.ts    # UserDetails model tests
```

### Test Configuration

Tests use Bun's native test runner with MongoDB integration. Ensure MongoDB is
running and set `MONGODB_URI` environment variable for test database connection.

## Exports

```typescript
// Main exports
export * from "./interfaces/decoded";
export * from "./models/user";
export * from "./models/userDetails";
export * from "./routes/users";
export * from "./services/user";
export * from "./schemas/user";
export * from "./utils/buildUserDetail";
```

## Notes

- **Single Role**: Each user has exactly one role (not multiple roles)
- **Profile Data**: All profile fields (`firstName`, `lastName`, etc.) live in
  `UserDetails`, not `User`
- **Type Sync**: `UserDetails.type` is always synced from `User.type` - never
  set directly
- **Status Filtering**: Use `status` field for filtering, not legacy
  `isArchived` flags
- **Phone Field**: Use `phone` field (not `contactNumber`)
- **Address City**: Use `address.city` field (not `address.location`)
