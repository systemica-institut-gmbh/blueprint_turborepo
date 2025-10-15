import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/hono/app.ts"],
  outDir: "dist",
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "esnext",
  bundle: false,
  splitting: false,
  external: [/@repo\/.+/],
});
