import { base } from '@wallarm-org/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  ignorePatterns: base.ignorePatterns,
  extends: [base],
  // The CLI entry reports progress on stdout.
  overrides: [{ files: ['src/index.ts'], rules: { 'no-console': 'off' } }],
});
