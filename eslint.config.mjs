// @ts-check
import { withPoupe } from '@poupe/eslint-config';
import globals from 'globals';

import withNuxt from './.nuxt/eslint.config.mjs';

export default withPoupe(withNuxt(), {
  ignores: ['.nuxt/**', '.output/**', '.wrangler/**', 'data/**', 'data-raw/**', 'public/data/**'],
}, {
  files: ['app/**/*.{ts,vue}'],
  languageOptions: { globals: globals.browser },
}, {
  files: ['scripts/**/*.mjs'],
  languageOptions: { globals: globals.node },
}, {
  files: ['**/*.css'],
  rules: {
    'css/no-invalid-properties': ['error', { allowUnknownVariables: true }],
    'css/use-baseline': ['error', { allowProperties: ['accent-color', 'backdrop-filter'] }],
  },
});
