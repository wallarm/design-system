import { afterEach, expect } from '@rstest/core';
import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';

import { collectNameWarnings } from './src/testing/nameWarnings';

expect.extend(matchers);

// A part nobody can name, or a change whose event its reason doesn't list (`kernel/reasons.ts`),
// fails the test that rendered it (a test expecting the warning spies it).
// The check runs a task after mount: wait one (with the real timer) before unmounting.
const drain = collectNameWarnings();
const later = globalThis.setTimeout;

afterEach(async () => {
  await new Promise(resolve => later(resolve));
  const warnings = drain();
  cleanup();
  expect(warnings).toEqual([]);
});
