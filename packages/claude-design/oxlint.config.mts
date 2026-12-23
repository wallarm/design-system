import { base } from '@wallarm-org/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [base],
  ignorePatterns: [...base.ignorePatterns, 'src/assets/cover.html'],
  overrides: [
    {
      // The React 18 harness renders the export under React 18, where forwardRef and memo are the real APIs.
      files: ['src/harness/react18.ts'],
      rules: { 'no-restricted-imports': 'off' },
    },
  ],
});
