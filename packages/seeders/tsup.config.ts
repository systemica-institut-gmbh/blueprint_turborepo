import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  outDir: "dist",
  format: ["esm", "cjs"],
  dts: { resolve: false },
  sourcemap: true,
  clean: true,
  target: "es2022",
  bundle: true,
  splitting: false,
  external: [/@repo\/.+/, "mongoose", "bcryptjs"],
});
