// eslint.config.js
import * as baseConfig from './packages/eslint-config/base.js';

export default [
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'build/**',
      '.next/**',
      '.turbo/**',
      'apps/sample/infra/data/**',
      'docs/**',
      'coverage/**'
    ]
  },
  ...(Array.isArray(baseConfig.default) ? baseConfig.default : [baseConfig.default]).filter(Boolean),
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
    },
  }
];