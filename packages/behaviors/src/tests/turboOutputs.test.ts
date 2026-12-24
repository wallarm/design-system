import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from '@rstest/core';

const read = (path: string): unknown => JSON.parse(readFileSync(resolve(__dirname, path), 'utf8'));

// `build` runs scripts/docs.ts, which writes the gitignored docs/ that `files` ships.
// Turbo restores only declared outputs on a cache hit, so docs/** must be one of them.
describe('turbo build outputs', () => {
  it('caches every directory the build writes and the package ships', () => {
    expect(read('../../turbo.json')).toMatchObject({
      tasks: { build: { outputs: expect.arrayContaining(['dist/**', 'docs/**']) } },
    });
    expect(read('../../package.json')).toMatchObject({
      scripts: { build: expect.stringContaining('scripts/docs.ts') },
    });
  });
});
