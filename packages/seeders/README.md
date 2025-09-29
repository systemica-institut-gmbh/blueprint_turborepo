# @repo/seeders

Database seeding package for the Blueprint Turborepo application. This package
provides comprehensive database initialization for user roles, administrative
users, and authentication setup.

## Purpose

This package handles the initial database setup and provides:

- **Role Seeding**: Creates default user roles (Super Admin, Admin, User,
  Editor, Support, Finance, Vault Admin)
- **User Seeding**: Creates administrative users with proper authentication
  details
- **Database Initialization**: Ensures the application has the necessary base
  data to function

## Structure

```
src/
└── processors/          # Seeding logic processors
    ├── index.ts            # Main seeder orchestrator
    ├── roleSeeder.ts       # Role creation and management
    └── userSeeder.ts       # Admin user creation and setup
```

## Features

### Role Seeder

- Creates predefined user roles with proper type assignments
- Prevents duplicate role creation
- Supports role hierarchy (Super Admin > Admin > User, etc.)

### User Seeder

- Creates Super Admin and Admin users
- Sets up complete authentication infrastructure
- Generates secure passwords and recovery codes
- Links users to appropriate roles
- Creates user details and authentication records

## Installation

```bash
bun install
```

## Usage

### Run All Seeders

```bash
bun run index.ts
```

### Run Individual Seeders

```typescript
import { roleSeeder } from "./src/processors/roleSeeder";
import { userSeeder } from "./src/processors/userSeeder";

// Seed roles only
await roleSeeder();

// Seed users only
await userSeeder();

// Or run both through the main processor
import { seedInitialDataProcessor } from "./src/processors";
await seedInitialDataProcessor();
```

### Programmatic Usage

```typescript
import { seedInitialDataProcessor } from "@repo/seeders/processors";

// Initialize database with all seed data
await seedInitialDataProcessor();
```

## Dependencies

- **@repo/auth**: For role and authentication models
- **@repo/users**: For user and user details models
- **@repo/shared**: For constants and utilities

## Safety Features

- **Idempotent**: Safe to run multiple times without creating duplicates
- **Error Handling**: Comprehensive error handling with detailed logging
- **Validation**: Ensures required roles exist before creating users
- **Transaction Safety**: Creates related documents in proper order

## Environment Requirements

Ensure your database connection is properly configured before running seeders.
The seeders will:

1. Check for existing data
2. Create missing roles if needed
3. Create admin users with proper authentication
4. Log all operations for debugging

## Notes

- Passwords are automatically hashed using bcrypt
- Recovery codes are generated for account recovery
- User ciphers are automatically generated based on personal data
- All timestamps are automatically set
- Data retention policies are applied to created users

## Troubleshooting

If seeding fails:

1. Check database connectivity
2. Ensure required models are accessible
3. Verify role constants are properly defined
4. Check console logs for specific error messages
