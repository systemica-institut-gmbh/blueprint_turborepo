# PDF Processing Module Documentation

---

## Table of Contents

1. [Configuration](#configuration)
2. [Generating PDFs](#generating-pdfs)
3. [Merging PDFs](#merging-pdfs)
4. [Template Processing](#template-processing)
5. [Caching Mechanisms](#caching-mechanisms)
6. [Examples](#examples)
7. [Error Handling](#error-handling)
8. [Dependencies](#dependencies)

---

## Configuration

Configuration is managed via `pdfConfig.ts`, which includes template paths,
header/footer variables, and browser recycling limits.

### Key Functions

| Function                          | Description                                                                   |
| --------------------------------- | ----------------------------------------------------------------------------- |
| `setConfig(configKey)`            | Switches the active configuration. Throws an error if `configKey` is invalid. |
| `getConfig()`                     | Returns the currently active configuration object.                            |
| `addConfig(configKey)`            | Creates a new empty configuration entry.                                      |
| `updateConfig(configKey, config)` | Updates an existing configuration with new values (shallow merge).            |

### Example Setup

```typescript
import {
  setConfig,
  addConfig,
  updateConfig,
} from "@blueprint/config/pdfConfig";

// Use the 'default' configuration
setConfig("default");

// Create and populate a new configuration
addConfig("customInvoice");
updateConfig("customInvoice", {
  templateFolderPath: "/templates/invoices",
  headerVariables: { documentType: "INVOICE" },
});

// Fallback handling
try {
  setConfig("nonExistentConfig");
} catch (error) {
  console.error("Configuration error:", error.message);
  setConfig("default"); // Fallback to default
}
```

### Environment Variables

Header/footer variables are populated from environment variables (e.g., `.env`):

```env
SENDERCOMPANYNAMEOFFICIAL="Acme Corp"
SENDERSTREETADDRESS="123 Main St"
```

---

## Generating PDFs

Generates PDFs from dynamic HTML templates using Playwright and Svelte.

### Key Functions

- **`generatePdfProcessor(params)`**: Generates a PDF from a template.

### Example

```typescript
import { generatePdfProcessor } from "@blueprint/pdf/generatePdfProcessor";

const pdfBuffer = await generatePdfProcessor({
  template: {
    contentFileName: "invoice", // Refers to /templates/pdf/contents/invoice.html
    contentVariables: { invoiceId: "INV-2023-001", total: "$299.99" },
  },
  pdfFormat: "landscape", // landscape | portrait
  renderResult: "<html>...</html>",
});
```

---

## Merging PDFs

Combines multiple PDFs into a single file using `pdf-lib`.

### Key Function

- **`mergePdfProcessor(params)`**: Merges PDFs and returns a `base64` string,
  `Buffer`, or saves to a file.

### Example

```typescript
import { mergePdfProcessor } from "@blueprint/pdf/mergePdfProcessor";

// Merge to base64
const mergedBase64 = await mergePdfProcessor({
  inputFilePaths: ["page1.pdf", "page2.pdf"],
  outputType: "base64",
});

// Save to file
await mergePdfProcessor({
  inputFilePaths: "single-page.pdf",
  outputFilePath: "/merged.pdf",
  outputType: "file",
});
```

---

## Template Processing

Uses Svelte components to render dynamic HTML templates.

```
templates/pdf/
├── base.html                // Base template
├── components/
│   ├── images               // Image assets
│   |   ├── logo.png         // Company logo
│   ├── logo.html            // Logo section
│   ├── header.html          // Header section
│   ├── footer.html          // Footer section
│   └── style.css            // CSS styles
└── contents/
    └── [template-name].html // Dynamic content (e.g., "welcome.html")
```

### Key Features

- **Template Prewarming**: Loads static assets (headers, footers, CSS) into
  memory.
- **Validation**: Checks for required fields like `contentFileName`.

### Example Svelte Template

**File:** `templates/pdf/contents/invoice.html`

```svelte
<h1>Invoice {invoiceId}</h1>
<p>Total: {total}</p>
```

---

## Caching Mechanisms

1. **Browser/Page Pooling**:
   - Reuses Playwright browser instances.
   - Recycled after 1 hour or 1000 PDFs (`MAX_BROWSER_AGE_MS`,
     `MAX_BROWSER_USAGE`).
2. **Template Cache**:
   - Precompiled Svelte templates (e.g., headers/footers).
3. **Render Cache**:
   - Final HTML outputs cached using SHA-256 keys.

---

## Examples

### Full Workflow

```typescript
// 1. Configure
import { setConfig } from "@blueprint/config/pdfConfig";
setConfig("default");

// 2. Render Template
const renderResult = await renderHtmlProcessor({
  template: {
    contentFileName: "invoice",
    contentVariables: { invoiceId: "INV-2023-001", total: "$299.99" },
  },
  pdfFormat: "landscape",
});

// 3. Generate PDF
const pdf = await generatePdfProcessor({
  template: {
    contentFileName: "report",
    contentVariables: { title: "Q4 Financials" },
  },
  pdfFormat: "portrait",
  renderResult,
});

// 4. Merge with another PDF
const merged = await mergePdfProcessor({
  inputFilePaths: [pdf, "/appendices/appendix-a.pdf"],
  outputType: "buffer",
});
```

### Dynamic Configuration

```typescript
// Update header variables at runtime
updateConfig("default", {
  headerVariables: {
    formData: { documentType: "CONFIDENTIAL" },
  },
});
```

---

## Error Handling

- **Missing Templates**: Falls back to default templates if custom paths are
  inaccessible.
- **Invalid Configurations**: Throws `Error("Config 'X' not found")` for invalid
  keys.
- **Validation Errors**: Checks for required fields (e.g., `contentFileName`).

---

## Dependencies

- **Playwright Chromium**: PDF rendering.
- **`pdf-lib`**: PDF merging.
- **Svelte**: Dynamic HTML templating.
- **`esbuild`**: Bundling Svelte components.

---

This document provides a comprehensive guide to using the PDF processing module.
For advanced use cases, refer to inline code comments and type definitions.
