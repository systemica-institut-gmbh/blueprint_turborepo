import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  outDir: "dist",
  format: ["esm", "cjs"],
  dts: false,
  sourcemap: true,
  clean: true,
  target: "esnext",
  bundle: false,
  splitting: false,
});
