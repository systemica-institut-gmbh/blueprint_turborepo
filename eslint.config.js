// eslint.config.js
import { config as base } from "./packages/eslint-config/base.js";
import turboPlugin from "eslint-plugin-turbo";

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
    plugins: {
      turbo: turboPlugin,
    },
    rules: {
      "turbo/no-undeclared-env-vars": "off",
    },
  },
  // Do NOT override TS parser settings from the shared config.
  // If you need JS-only overrides, scope them to JS files.
  {
    files: ["**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
    },
  },
];
