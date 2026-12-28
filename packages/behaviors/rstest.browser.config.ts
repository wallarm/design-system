import { defineConfig, mergeRstestConfig } from '@rstest/core';
import { reactConfig } from '@wallarm-org/rstest-config/react';

// Real-browser gates (`*.browser.test.tsx`) in headless Chromium: layout reads, style writes and
// forced layouts per pointer move, which jsdom cannot show. `pnpm test:browser`.
export default defineConfig(
  mergeRstestConfig(reactConfig, {
    include: ['src/**/*.browser.test.{ts,tsx}'],
    // PERF_REPORT=1 prints every move's counts (the page has no process.env of its own).
    source: {
      define: { 'process.env.PERF_REPORT': JSON.stringify(process.env.PERF_REPORT ?? '') },
    },
    browser: {
      enabled: true,
      provider: 'playwright',
      browser: 'chromium',
      headless: true,
      screenshotFailures: false,
    },
  }),
);
