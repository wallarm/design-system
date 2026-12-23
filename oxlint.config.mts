import { base } from '@wallarm-org/oxlint-config';
import { defineConfig } from 'oxlint';

// Root files, scripts/ and packages/configs/*; every app and package has its own config.
export default defineConfig({
  ignorePatterns: base.ignorePatterns,
  extends: [base],
  // Release scripts report progress on stdout.
  overrides: [{ files: ['packages/configs/publishing/**'], rules: { 'no-console': 'off' } }],
});
