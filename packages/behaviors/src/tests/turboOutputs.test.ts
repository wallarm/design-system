import { describe, expect, it } from '@rstest/core';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => JSON.parse(readFileSync(resolve(__dirname, path), 'utf8'));

// `build` runs scripts/docs.ts, which writes the gitignored docs/ that `files` ships.
// Turbo restores only declared outputs on a cache hit, so docs/** must be one of them.
describe('turbo build outputs', () => {
  it('caches every directory the build writes and the package ships', () => {
    const { outputs } = read('../../turbo.json').tasks.build;
    expect(outputs).toEqual(expect.arrayContaining(['dist/**', 'docs/**']));
    expect(read('../../package.json').scripts.build).toContain('scripts/docs.ts');
  });
});
