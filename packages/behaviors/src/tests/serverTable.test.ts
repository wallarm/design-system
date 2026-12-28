// Every primitive renders on a server from state alone (R308); an exempt one is
// checked in coverage.test.ts that it still fails.
import { describe, expect, it } from '@rstest/core';

import { exempt } from './coverageExemptions';
import { FIXTURES } from './fixtures';

describe('server table', () => {
  it.each(Object.entries(FIXTURES).filter(([name]) => !exempt(name, 'server')))(
    '%s renders on a server with no browser read',
    (_, f) => {
      f.server();
    },
  );

  // Markup `index="0"` parses as a number, so the shown step matches it (R287).
  it('stepper marks the first step current from markup', () => {
    const html = FIXTURES.stepper?.server();
    expect(html).toContain('aria-current="step"');
    expect(html).not.toMatch(/<[^>]*data-part="content"[^>]*hidden/);
  });
});
