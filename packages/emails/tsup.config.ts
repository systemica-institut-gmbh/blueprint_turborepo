// tsup.config.ts
import { defineConfig } from "tsup";
import fs from "fs/promises";

const entry = [
  "src/**/*.ts",
  "src/**/*.tsx",
  "!src/**/__tests__/**",
  "!src/**/*.test.ts",
  "!src/**/*.test.tsx",
  "!src/**/*.spec.ts",
  "!src/**/*.spec.tsx",
];

export default defineConfig({
  entry,
  format: ["esm"],
  dts: true,
  sourcemap: true,
  outDir: "dist",
  onSuccess: async () => {
    await fs.cp("src/templates", "dist/templates", { recursive: true });
    console.log("[emails] Copied templates → dist/templates");
    console.log("emails built successfully");
  },
});
