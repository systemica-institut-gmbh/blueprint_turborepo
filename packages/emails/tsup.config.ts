// tsup.config.ts
import { defineConfig } from "tsup";
import fs from "fs/promises";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  outDir: "dist",
  onSuccess: async () => {
    await fs.cp("src/templates", "dist/templates", { recursive: true });
    console.log("[emails] Copied templates → dist/templates");
    console.log("emails built successfully");
  },
});
