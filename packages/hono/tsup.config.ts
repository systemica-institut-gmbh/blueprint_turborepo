import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/runtime/app.ts"],
  outDir: "dist",
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "es2022",
  external: [/@repo\/.+/, "hono", "hono-openapi", "hono-sessions"],
  bundle: false,
  splitting: false,
});
