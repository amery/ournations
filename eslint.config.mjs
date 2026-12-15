// @ts-check
import { withPoupe } from '@poupe/eslint-config';
import globals from 'globals';

import withNuxt from './.nuxt/eslint.config.mjs';

export default withPoupe(withNuxt(), {
  ignores: ['.nuxt/**', '.output/**', '.tmp/**', '.wrangler/**', 'data/**', 'public/data/**'],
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
}, {
  files: ['**/*.md'],
  rules: {
    'markdownlint/md013': ['error', {
      code_block_line_length: 120,
      code_blocks: true,
      heading_line_length: 80,
      headings: true,
      line_length: 80,
      stern: false,
      strict: true,
      tables: false,
    }],
  },
});
