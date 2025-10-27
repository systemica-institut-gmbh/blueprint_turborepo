import { defineConfig } from "tsup";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/routes/index.ts",
    "src/schemas/index.ts",
    "src/services/index.ts",
  ],
  outDir: "dist",
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "es2022",
  bundle: false,
  splitting: false,
  external: [/@repo\/.+/, "mongoose"],
});
