// Every primitive renders on a server from state alone (R308); an exempt one is
// checked in coverage.test.ts that it still fails.
import { describe, it } from '@rstest/core';
import { exempt } from './coverageExemptions';
import { FIXTURES } from './fixtures';

describe('server table', () => {
  it.each(Object.entries(FIXTURES).filter(([name]) => !exempt(name, 'server')))(
    '%s renders on a server with no browser read',
    (_, f) => {
      f.server();
    },
  );
});
