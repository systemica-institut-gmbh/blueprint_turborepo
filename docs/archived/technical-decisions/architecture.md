# Controller – Service - Processor

## TL;DR

- **Controller**: Handles HTTP requests, validates input, and invokes the
  appropriate service methods. Sends responses back to the client.
- **Service**: Orchestrates the operations and may call multiple processors to
  perform tasks.
- **Processor**: Performs a specific task.

---

## Longer Read

### Service Layer

- **Focus**: Orchestration and Business Logic
- **Definition**: Acts as an intermediary between controllers (handling HTTP
  requests) and processors (performing specific tasks).
- **Purpose**: Contains the business logic, orchestrating operations required to
  fulfill a request. Handles validation, transaction management, error handling,
  and invokes the appropriate processors.
- **Analogy**: A project manager who gathers requirements, delegates tasks to
  specialists, and ensures project completion.

### Processor Layer

- **Focus**: Task Execution
- **Definition**: Responsible for performing specific tasks as directed by the
  service layer. Each processor adheres to the Single Responsibility Principle.
- **Purpose**: Specialized to perform actual business operations, promoting code
  modularity and reusability.
- **Analogy**: Specialists focusing on specific tasks, like creating PDFs,
  sending emails, or processing authentication tokens.

---

## Controllers

- **authController** ✅: Handles all auth-related requests, including different
  authentications such as password, TOTP, etc.
- **emailController** ✅: Handles all email-related requests, from sending to
  receiving.
- **pdfController** ◐: Handles PDF requests if there is an HTTP request;
  otherwise, service invocation is direct.
- **Incorrect examples**:
  - `auth/authController.ts` ✘: Should be part of a single controller handling,
    validating, and invoking the service.
  - `auth/passwordController.ts` ✘: Should be part of a single controller
    handling, validating, and invoking the service.

---

## Services

- A service is named after the subject it processes and initialized once to
  facilitate tasks end-to-end.
- Each task represents a single method calling a processor with required
  functionality.

### Correct Service Examples

- `.../services/userService.ts` ✅: Handles all user-related business logic.
- `.../services/pdfService.ts` ✅: Handles all PDF-related business logic.
- `.../services/emailService.ts` ✅: Handles all email-related business logic.
- `.../services/authService.ts` ✅: Handles all auth business logic.
- `.../services/user/userService.ts` ✅: Same as before, but in a subdir.
- `.../services/pdf/pdfService.ts` ✅: Same as before, but in a subdir

### Incorrect Service Examples

- `.../services/auth/passwordService.ts` ✘: Should be part of `authService`.
- `.../services/auth/totpService.ts` ✘: Should be part of `authService`.
- `.../services/pdfController.ts` ✘: Incorrect directory.
- `.../services/ServiceEmail.ts` ✘: Incorrect name.

---

## Processors

- Named after the service method calling the processor, aiming for 150-250 lines
  of code.
- Each processor gets a verb-based name.
- Processors should not call other processors directly; instead, the service
  should orchestrate the calls.
- Processors should be stateless and not store any data between calls. Also, no
  side effects should be present.
- Processors should be easily testable and have a single responsibility.
- Documentations should be present for each processor, explaining the purpose
  and usage.
  - Keep documentations in blueprint_guide/processors

### Correct Processor Examples

- `…/processors/pdf/createPdfProcessor` ✅
- `…/processors/email/createEmailProcessor` ✅
- `…/processors/auth/authenticateSessionProcessor` ✅

### Incorrect Processor Examples

- `…/processors/createPDFProcessor` ✘: Incorrect name and directory.
- `…/processors/pdfProcessorCreate` ✘: Incorrect name and directory.

---
