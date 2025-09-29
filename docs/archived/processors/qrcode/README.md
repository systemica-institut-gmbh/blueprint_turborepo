# QR Code Generation Module Documentation

This document explains the QR code generation module, which includes creating
basic QR codes for arbitrary text and EPC-compliant QR codes for payment
processing. The module uses the `qrcode` library for generation and supports
customization.

---

## Table of Contents

1. [Basic QR Code Generation](#basic-qr-code-generation)
2. [EPC QR Code Generation](#epc-qr-code-generation)
3. [Examples](#examples)
4. [Error Handling](#error-handling)
5. [Dependencies](#dependencies)

---

## Basic QR Code Generation

Generates QR codes for any text input (e.g., URLs, plain text).

### Function

**`generateBasicQrCodeProcessor(text, options?)`**

- **Parameters**:
  - `text`: Non-empty string to encode.
  - `options` (optional): Customization options (colors, size).
- **Returns**: `Promise<string>` (Data URL of the QR code).

### Default Options

```typescript
{
  color: { dark: "#363F4A", light: "#ffffff" },
  width: 300
}
```

### Example

```typescript
import { generateBasicQrCodeProcessor } from "@blueprint/shared/processors/qrcode/generateBasicQrCodeProcessor";

// Generate a QR code for a URL
const dataUrl = await generateBasicQrCodeProcessor("https://example.com", {
  width: 400,
  color: { dark: "#000000", light: "#F0F0F0" },
});
```

---

## EPC QR Code Generation

Generates QR codes for payment transactions following the European Payments
Council (EPC) standard.

### Function

**`generateEpcQrCodeProcessor(params, options?)`**

- **Parameters**:
  - `params`: Payment details (see `IGenerateQrCode` interface below).
  - `options` (optional): Customization options (same as basic QR code).
- **Returns**: `Promise<string>` (Data URL of the QR code).

### `IGenerateQrCode` Interface

```typescript
interface IGenerateQrCode {
  paymentAmount: number;
  invoiceNumber: string;
  BIC?: string; // Optional
  CreditorName?: string; // Falls back to DEFAULT_CREDITOR_NAME
  IBAN?: string; // Falls back to DEFAULT_IBAN
}
```

### Required Environment Variables

```env
DEFAULT_CREDITOR_NAME="Acme Corp"
DEFAULT_IBAN="DE89370400440532013000"
```

### Example

```typescript
import { generateEpcQrCodeProcessor } from "@blueprint/shared/processors/qrcode/generateEpcQrCodeProcessor";

// Generate an EPC QR code
const dataUrl = await generateEpcQrCodeProcessor({
  paymentAmount: 49.99,
  invoiceNumber: "INV-2023-001",
  CreditorName: "Acme Corp", // Optional (uses env var if omitted)
  IBAN: "DE89370400440532013000", // Optional (uses env var if omitted)
});
```

---

## Examples

### Basic QR Code Workflow

```typescript
// Generate a QR code for a Wi-Fi login
const wifiConfig = `WIFI:S:MyNetwork;T:WPA;P:Password123;;`;
const qrCode = await generateBasicQrCodeProcessor(wifiConfig);
```

### EPC QR Code Workflow

```typescript
// Generate a payment QR code with defaults from environment
const paymentQR = await generateEpcQrCodeProcessor({
  paymentAmount: 150.0,
  invoiceNumber: "INV-2023-002",
});

// Embed in an HTML image tag
<img src={paymentQR} alt="Payment QR Code" />;
```

---

## Error Handling

- **Basic QR Code**:
  - Throws `Error("Text must be a non-empty string...")` for invalid input.
- **EPC QR Code**:
  - Throws `Error("Payment amount must be greater than 0")` for invalid amounts.
  - Throws `Error("Missing required environment variables...")` if defaults are
    not configured.

---

## Dependencies

- **`qrcode`**: Core QR code generation library.
- **EPC Standard Compliance**: Validates payment data structure for
  compatibility.

---

This documentation covers core use cases. For advanced customization (e.g.,
error correction levels), refer to the `qrcode` library documentation.
