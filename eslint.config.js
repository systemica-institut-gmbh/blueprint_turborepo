// eslint.config.js
import { config as base } from "./packages/eslint-config/base.js";

export default [
  {
    ignores: [
      "node_modules/**",
      "dist/**",
      "build/**",
      ".next/**",
      ".turbo/**",
      "apps/sample/infra/data/**",
      "docs/**",
      "coverage/**",
    ],
  },
  ...base,
  {
    files: ["**/*.{ts,tsx,js,jsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
    },
  },
  {
    files: ["packages/**"],
    rules: {
      "turbo/no-undeclared-env-vars": "off",
    },
  },
];
