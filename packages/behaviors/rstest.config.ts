import { defineConfig, mergeRstestConfig } from '@rstest/core';
import { reactConfig } from '@wallarm-org/rstest-config/react';

export default defineConfig(
  mergeRstestConfig(reactConfig, {
    testEnvironment: 'jsdom',
    setupFiles: ['./rstest.setup.ts'],
    // Real-browser gates run apart: `test:browser` (rstest.browser.config.ts).
    exclude: ['**/*.browser.test.{ts,tsx}'],
  }),
);
