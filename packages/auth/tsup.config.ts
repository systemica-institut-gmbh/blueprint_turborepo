import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/**/*.ts", "!src/routes/__test__/**"],
  outDir: "dist",
  format: ["esm", "cjs"],
  dts: false,
  sourcemap: true,
  clean: true,
  target: "es2022",
  bundle: false,
  splitting: false,
  external: [
    /@repo\/.+/, // treat workspace deps as externals
    "mongoose",
    "bcryptjs",
    "speakeasy",
  ],
});
