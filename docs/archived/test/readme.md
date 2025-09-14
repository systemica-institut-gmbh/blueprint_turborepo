# Testing Setup with Vitest and @vitest/ui

This document explains how we configured and used **Vitest** along with **@vitest/ui** to run tests and visualize results in a web-based UI, instead of just the terminal.

---

## 1. Installation

First, install the required packages:

```bash
npm install --save-dev vitest @vitest/ui vite dotenv
```

(You also need `vite` because Vitest is built on top of Vite.)

---

## 2. Vitest Configuration

We created a `vitest.config.ts` file to configure Vitest according to the project's needs.

```ts
import { config } from "dotenv";
import { defineConfig } from "vite";
import path from "path";

export default defineConfig({
  test: {
    env: {
      ...config({ path: path.resolve(process.cwd(), ".env.test") }).parsed,
    },
    globals: true,
    environment: "node",
    reporters: [
      "default",
      ["junit", { outputFile: "./__tests__/result/junit-report.xml" }],
    ],
    setupFiles: [path.resolve(__dirname, "__tests__/setup.ts")],
    include: [
      "./__tests__/unit/**/*.{test,spec}.{ts,tsx}",
      "**/*.{test,spec}.{ts,tsx}",
    ],
    exclude: ["node_modules", "dist", ".idea", ".git", ".cache"],
    alias: {
      "@blueprint": path.resolve(__dirname, ".."),
      "@blueprint/shared": path.resolve(__dirname, "../shared"),
      "@blueprint/backend": path.resolve(__dirname, "../backend"),
    },
  },
});
```

### Key Points

- **Environment Variables:**  
  Loads `.env.test` file during test runs.
- **Globals:**  
  Enabled global test syntax (`describe`, `it`, `expect`, etc.).
- **Environment:**  
  Using `node` environment.
- **Reporters:**  
  Outputs a JUnit-style XML report to `./__tests__/result/junit-report.xml`.
- **Setup Files:**  
  Executes `__tests__/setup.ts` before running tests.
- **Include/Exclude:**  
  Includes unit tests under `__tests__/unit/` and global test files.
- **Alias:**  
  Added path aliases for easier imports.

---

## 3. NPM Scripts

We added the following scripts to `package.json`:

```json
"scripts": {
  "test:dev": "vitest",
  "test:ui": "vitest --ui",
  "test:coverage": "vitest --coverage"
}
```

### Script Usage

- **Run Tests (Dev Mode):**

  ```bash
  npm run test:dev
  ```

  Runs all tests in the terminal.

- **Run Tests with Web UI:**

  ```bash
  npm run test:ui
  ```

  Starts the Vitest Web UI.  
  Access the UI at `http://localhost:51204/` or whichever port Vitest chooses.

- **Run Tests with Coverage:**

  ```bash
  npm run test:coverage
  ```

  Generates a code coverage report.

- **To run a specific test:**

    ```bash
    npx vitest directory_or_file_name
    ```

    This will run all tests in the specified directory or file.

- **To run a specific test with coverage:**

    ```bash
    npx vitest --coverage directory_or_file_name
    ```

    This will run all tests in the specified directory or file and generate a code coverage report.

---

## 4. Running the Web UI

- **To run tests using the web-based interface:**

    ```bash
    npm run test:ui
    ```

- **To run a specific test with the Web UI:**

    ```bash
    npx vitest --ui directory_or_file_name
    ```

    This will run all tests in the specified directory or file and open the Web UI.

The browser will open the Web UI automatically (or you can visit the link manually). You can:

- View all test files
- Run individual tests
- Rerun failed tests
- Filter and search tests
- See error stack traces easily

---

## 5. Example Test

An example unit test looks like this:

```ts
// __tests__/unit/example.test.ts
import { describe, it, expect } from "vitest";

describe('Example test', () => {
  it('should pass correctly', () => {
    expect(2 + 2).toBe(4);
  });
});
```

This test will automatically appear in the console/Web UI after saving.

---

## 6. Notes and Tips

- **Hot Reload:**  
  When you save a file, the console/Web UI automatically updates the results.
- **Filtering:**  
  You can filter tests by file or by test name directly from the UI.
- **Setup Files:**  
  If you need to mock globals, setup database connections, etc., use `__tests__/setup.ts`.
- **JUnit Reports:**  
  If you use CI/CD pipelines, the generated `junit-report.xml` can be uploaded for test reporting.
- **Environment Management:**  
  Keep separate `.env.test` file to isolate testing-specific environment variables.

---

# Conclusion

Using **Vitest** together with **@vitest/ui** makes testing smoother, faster, and more intuitive.  
Instead of reading test results in the console, developers can interact with tests through a clean Web UI — improving debugging speed and overall experience.
