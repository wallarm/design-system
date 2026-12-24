// Every horizontal primitive mirrors its arrows right to left (R308); an exempt
// one is checked in coverage.test.ts that it still fails.
import { afterEach, describe, it } from '@rstest/core';

import { exempt } from './coverageExemptions';
import { FIXTURES } from './fixtures';

afterEach(() => {
  document.body.replaceChildren();
});

describe('direction table', () => {
  it.each(
    Object.entries(FIXTURES).filter(([name, f]) => f.keys.length && !exempt(name, 'direction')),
  )('%s mirrors its arrows right to left', async (_, f) => {
    await f.direction();
  });
});
