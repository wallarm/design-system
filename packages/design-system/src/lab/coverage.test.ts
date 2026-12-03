// Gate (X-02 part 2): every lab twin has a look-parity test, a story, an analytics test, a
// data-testid locator and an e2e spec — or a TWIN_EXEMPTIONS entry saying why not. Exemptions are
// shrink-only: one the twin no longer needs fails the gate until it is removed.

import { describe, expect, it } from '@rstest/core';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type CoverageCheck, TWIN_EXEMPTIONS } from './coverageExemptions';

const LAB = __dirname;
const NOT_TWINS = new Set(['lib', 'testing', 'primitives']);

const twins = readdirSync(LAB, { withFileTypes: true })
  .filter(
    entry =>
      entry.isDirectory() &&
      !NOT_TWINS.has(entry.name) &&
      existsSync(join(LAB, entry.name, 'index.ts')),
  )
  .map(entry => entry.name)
  .sort();

const files = (twin: string): string[] =>
  (readdirSync(join(LAB, twin), { recursive: true }) as string[]).map(path =>
    join(LAB, twin, path),
  );

const tests = (twin: string): string[] =>
  files(twin)
    .filter(path => /\.test\.tsx?$/.test(path))
    .map(path => readFileSync(path, 'utf8'));

const CHECKS: Record<CoverageCheck, (twin: string) => boolean> = {
  look: twin => tests(twin).some(source => /\blookParity\(/.test(source)),
  story: twin => files(twin).some(path => path.endsWith('.stories.tsx')),
  analytics: twin => tests(twin).some(source => source.includes('data-analytics-id')),
  testid: twin => tests(twin).some(source => /getByTestId|data-testid/.test(source)),
  e2e: twin => files(twin).some(path => path.endsWith('.e2e.ts')),
};

const exempt = (twin: string, check: CoverageCheck): boolean =>
  (TWIN_EXEMPTIONS[twin] ?? []).some(entry => entry.check === check);

describe('lab coverage matrix', () => {
  it('finds the twins', () => {
    expect(twins).toContain('Dialog');
    expect(twins).not.toContain('FilterInput');
  });

  it.each(twins)('%s is covered', twin => {
    const missing = (Object.keys(CHECKS) as CoverageCheck[]).filter(
      check => !exempt(twin, check) && !CHECKS[check](twin),
    );
    expect(missing).toEqual([]);
  });

  it('every exemption is still needed (shrink-only)', () => {
    const stale = Object.entries(TWIN_EXEMPTIONS).flatMap(([twin, entries]) =>
      entries
        .filter(entry => !twins.includes(twin) || CHECKS[entry.check](twin))
        .map(entry => `${twin}: ${entry.check}`),
    );
    expect(stale).toEqual([]);
  });
});
