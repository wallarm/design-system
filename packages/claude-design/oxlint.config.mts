import { base } from '@wallarm-org/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [base],
  ignorePatterns: [...base.ignorePatterns, 'src/assets/cover.html'],
});
