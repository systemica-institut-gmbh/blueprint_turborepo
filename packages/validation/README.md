# @repo/validation

Zod validation utilities package for the Blueprint Turborepo application. This
package provides comprehensive validation schemas and utilities for common data
types including strings, numbers, dates, currencies, banking information, and
more.

## Usage

#### To build

```bash
bunx turbo run build --filter=@repo/validation
```

#### To add to a consumer package `apps` or `packages` (package.json)

```json
{
  "dependencies": {
    "@repo/validation": "workspace:*"
  }
}
```

Then, just run `bun install` in the consumer package.

## Purpose

This package handles all validation concerns across the application, providing:

- Type-safe validation schemas with full TypeScript support
- Locale-aware parsing for dates, currencies, and numbers
- International standards compliance (IBAN, BIC, postal codes)
- Reusable validation patterns for common data types
- Comprehensive error handling with descriptive messages
- Performance-optimized validation for high-frequency use cases

## Structure

```
src/
├── zod/                   # Zod validation schemas
│   ├── array.ts           # Array validation utilities
│   ├── bank.ts            # Banking information validation
│   ├── base64.ts          # Base64 encoding validation
│   ├── boolean.ts         # Boolean validation
│   ├── conditional.ts     # Conditional validation
│   ├── currency.ts        # Currency and money validation
│   ├── date.ts            # Date validation and utilities
│   ├── email.ts           # Email validation
│   ├── id.ts              # ID validation
│   ├── number.ts          # Number validation
│   ├── pagination.ts      # Pagination validation
│   ├── percentage.ts      # Percentage validation
│   ├── phone.ts           # Phone number validation
│   ├── postalCode.ts      # Postal code validation
│   ├── string.ts          # String validation
│   ├── time.ts            # Time validation
│   └── url.ts             # URL validation
```

## Key Features

- **String Validation**: Trimmed strings, non-empty validation, flexible array
  handling
- **Email Validation**: Normalized email addresses with punycode support
- **Date Validation**: Multiple format support (ISO, DD.MM.YYYY) with utilities
- **Currency Validation**: Locale-aware monetary amounts with proper formatting
- **Banking Validation**: IBAN/BIC validation with checksum verification
- **Number Validation**: Integers, decimals, ranges with locale support
- **Postal Code Validation**: Country-specific postal code validation
- **TypeScript Support**: Full type inference and type safety

## Basic Usage

### Most Common Validations

```typescript
import {
  nonEmptyString,
  optionalNonEmptyString,
  stringOrStringArray,
} from "@repo/validation/zod/string";
import { email } from "@repo/validation/zod/email";
import { date, addDays } from "@repo/validation/zod/date";

// String validation
const name = nonEmptyString.parse("John Doe"); // "John Doe"
const optional = optionalNonEmptyString.parse(""); // undefined

// Email validation with normalization
const userEmail = email.parse("  User@Example.COM  "); // "user@example.com"

// Date validation (multiple formats supported)
const userDate = date.parse("25.12.2023"); // "2023-12-25"
const futureDate = addDays("2023-12-25", 7); // "2024-01-01"
```

## Advanced Usage

### Custom Validation with Refinements

```typescript
import { z } from "zod";
import { nonEmptyString, moneyRounded } from "@repo/validation/zod/string";
import { moneyRounded } from "@repo/validation/zod/currency";
import { email } from "@repo/validation/zod/email";

const userSchema = z
  .object({
    customerName: nonEmptyString,
    amount: moneyRounded,
    email: email.optional(),
  })
  .refine((data) => data.amount > 0, { message: "Amount must be positive" });
```

### Combining Schemas

```typescript
import { z } from "zod";
import { nonEmptyString } from "@repo/validation/zod/string";
import { email } from "@repo/validation/zod/email";
import { date } from "@repo/validation/zod/date";

const userSchema = z.object({
  name: nonEmptyString,
  email: email,
  birthDate: date.optional(),
  preferences: z.array(z.string()).optional(),
});
```

### Error Handling

```typescript
import { z } from "zod";
import { email } from "@repo/validation/zod/email";

try {
  const userEmail = email.parse("invalid-email");
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error("Validation errors:", error.errors);
    // Handle validation errors
  }
}
```

## TypeScript Integration

All schemas provide full TypeScript support with proper type inference:

```typescript
import { email } from "@repo/validation/zod/email";
import { moneyRounded } from "@repo/validation/zod/currency";
import { date } from "@repo/validation/zod/date";

type UserEmail = z.infer<typeof email>; // string
type Amount = z.infer<typeof moneyRounded>; // number
type UserDate = z.infer<typeof date>; // string
```

## Performance Considerations

- **Efficient parsing**: Optimized transformations for common use cases
- **Minimal overhead**: Lightweight schemas with minimal runtime cost
- **Memory efficient**: Reusable schema instances
- **Fast validation**: Optimized for high-frequency validation scenarios

## Error Messages

All schemas provide descriptive, user-friendly error messages:

```typescript
// Clear error messages for debugging
try {
  email.parse("invalid");
} catch (error) {
  console.error(error.message); // "Invalid email"
}
```

## Dependencies

- **zod** - Core validation library
- **ibantools** - IBAN validation and formatting
- **bun** - Runtime and package manager

## Contributing

When adding new validation schemas:

1. Follow the existing naming conventions
2. Include comprehensive JSDoc documentation
3. Add examples for all public functions
4. Ensure TypeScript types are properly exported
5. Add tests for edge cases and error conditions
6. Update this README with new schemas
