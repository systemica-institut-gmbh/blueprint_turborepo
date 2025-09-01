# @repo/qr-code

QR code generation package for the Blueprint Turborepo application. This package provides comprehensive QR code generation functionality including standard QR codes and EPC (European Payments Council) compliant payment QR codes.

## Purpose

This package handles QR code generation and provides:

- Standard QR code generation with customizable options
- EPC (European Payments Council) compliant payment QR codes
- Support for various QR code formats and standards
- Customizable styling and appearance options
- Validation and error handling for QR code data
- Integration with payment systems and banking standards

## Structure

```
src/
├── constants/        # QR code configuration constants
│   └── index.ts        # Default QR code options
├── interfaces/       # TypeScript interfaces and types
│   └── index.ts        # QR code generation interfaces
├── processors/       # QR code generation processors
│   ├── generateEpcQrCode.ts  # EPC payment QR code generator
│   └── index.ts
├── schemas/          # Zod validation schemas
│   └── index.ts        # QR code validation schemas
└── index.ts          # Main package exports
```

## Key Features

- **EPC QR Codes**: Generate European Payments Council compliant payment QR codes
- **Standard QR Codes**: Basic QR code generation with custom data
- **Customizable Styling**: Configurable colors, size, and error correction
- **Data Validation**: Comprehensive validation for payment information
- **Error Handling**: Robust error handling and validation
- **TypeScript Support**: Full TypeScript support with type definitions

## Basic Usage

### EPC QR Code Generation

```typescript
import { generateEpcQrCodeProcessor } from "@repo/qr-code/processors";
import type { GenerateQrCodeOptions } from "@repo/qr-code/interfaces";

const paymentData = {
  paymentAmount: 99.99,
  reference: "INV-2024-001",
  bic: "DEUTDEFF",
  creditorName: "Acme Corporation",
  iban: "DE89370400440532013000",
};

const options: GenerateQrCodeOptions = {
  width: 300,
  margin: 2,
  backgroundColor: "#FFFFFF",
  dotColor: "#000000",
};

try {
  const qrCodeDataUrl = await generateEpcQrCodeProcessor(paymentData, options);
  // Returns: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
} catch (error) {
  console.error("QR code generation failed:", error.message);
}
```

### Standard QR Code Generation

```typescript
import { generateQrCodeProcessor } from "@repo/qr-code/processors";

const qrData = "https://example.com";
const options = {
  width: 256,
  margin: 1,
  backgroundColor: "#FFFFFF",
  dotColor: "#000000",
};

const qrCodeDataUrl = await generateQrCodeProcessor(qrData, options);
```

## EPC QR Code Format

The EPC QR code follows the European Payments Council standard with the following structure:

```
BCD
002
1
SCT
BIC
Creditor Name
IBAN
EURAmount
Purpose
Remittance
Reference
```

### Field Requirements

- **BIC**: Bank Identifier Code (8-11 characters)
- **Creditor Name**: Recipient name (max 70 characters)
- **IBAN**: International Bank Account Number (spaces removed)
- **Payment Amount**: Amount in EUR (0.01 to 999,999,999.99)
- **Reference**: Payment reference (max 140 characters)

## Configuration Options

### GenerateQrCodeOptions Interface

```typescript
interface GenerateQrCodeOptions {
  width?: number; // QR code width in pixels (default: 256)
  margin?: number; // Margin around QR code (default: 2)
  backgroundColor?: string; // Background color (default: "#FFFFFF")
  dotColor?: string; // QR code dot color (default: "#000000")
  errorCorrectionLevel?: "L" | "M" | "Q" | "H"; // Error correction level
}
```

### Default Options

```typescript
const defaultQrCodeOptions = {
  width: 256,
  margin: 2,
  backgroundColor: "#FFFFFF",
  dotColor: "#000000",
  errorCorrectionLevel: "M" as const,
};
```

## Validation

### EPC QR Code Validation

The package includes comprehensive validation for EPC QR codes:

- **Payment Amount**: Must be between 0.01 and 999,999,999.99
- **Reference**: Maximum 140 characters
- **BIC**: 8-11 character bank identifier
- **Creditor Name**: Maximum 70 characters
- **IBAN**: Valid IBAN format (spaces removed)
- **Payload Size**: Total payload must not exceed 331 bytes

### Error Handling

```typescript
try {
  const qrCode = await generateEpcQrCodeProcessor(paymentData, options);
} catch (error) {
  if (error.message.includes("EPC QR payload exceeds")) {
    // Handle payload size error
  } else if (error.message.includes("validation failed")) {
    // Handle validation error
  } else {
    // Handle other errors
  }
}
```

## Dependencies

This package relies on:

- `qrcode` - Core QR code generation library
- `zod` - Runtime type validation
- `@repo/shared` - Shared utilities and configurations

## Environment Variables

No specific environment variables are required for this package, but it integrates with the shared environment configuration from `@repo/shared`.

## Testing

Run tests for the QR code package:

```bash
cd packages/qr-code
bun test
```

## Contributing

When adding new QR code formats or processors:

1. Add new processor in `src/processors/`
2. Update interfaces in `src/interfaces/`
3. Add validation schemas in `src/schemas/`
4. Update exports in `src/index.ts`
5. Add tests for new functionality
