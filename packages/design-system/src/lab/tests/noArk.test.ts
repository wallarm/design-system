// Gate: lab and behaviors code must never reach Ark, Zag or @tanstack/react-virtual (R99), or a
// date library (R167, type-only imports included), directly or through a DS module.

import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { describe, expect, it } from '@rstest/core';

import { arkReach, DATE_LIBS } from '../testing/arkReach';

const SRC = resolve(__dirname, '../..');
const BEHAVIORS = resolve(__dirname, '../../../../behaviors/src');
const LAB_TESTING = join(__dirname, '../testing');

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    // The lab's own test helpers are Node-only; behaviors `src/testing` is published, so it is checked.
    if (entry.isDirectory()) return path === LAB_TESTING ? [] : sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.(test|stories)\./.test(entry.name) ? [path] : [];
  });

describe('arkReach', () => {
  it('flags a chain through a relative import', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
    const a = join(dir, 'a.ts');
    const b = join(dir, 'b.ts');
    writeFileSync(a, "import { x } from './b';\nexport const a = x;\n");
    writeFileSync(b, "import { Menu } from '@ark-ui/react/menu';\nexport const x = Menu;\n");
    expect(arkReach([a])).toEqual([{ entry: a, chain: [a, b, '@ark-ui/react/menu'] }]);
  });

  it('flags a chain through an export-from', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
    const a = join(dir, 'a.ts');
    const b = join(dir, 'b.ts');
    writeFileSync(a, "export { x } from './b';\n");
    writeFileSync(b, "import { machine } from '@zag-js/menu';\nexport const x = machine;\n");
    expect(arkReach([a])).toEqual([{ entry: a, chain: [a, b, '@zag-js/menu'] }]);
  });

  for (const [spec, index, first] of [
    ['@wallarm-org/behaviors', 'index.ts', './behaviors/platform/announce'],
    ['@wallarm-org/behaviors/testing', 'testing/index.ts', '../kernel/accessibleName'],
  ] as const) {
    it(`follows '${spec}' into behaviors src/${index}`, () => {
      const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
      const a = join(dir, 'a.ts');
      writeFileSync(a, `import { x } from '${spec}';\nexport const a = x;\n`);
      // The entry's first import stands in for a forbidden package, to see the walk enter it.
      const forbidden = new RegExp(`^${first.replace(/[./]/g, '\\$&')}$`);
      expect(arkReach([a], forbidden)).toEqual([
        { entry: a, chain: [a, join(BEHAVIORS, index), first] },
      ]);
    });
  }

  it('noArk flags a lab file that imports @tanstack/react-virtual', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
    const a = join(dir, 'a.tsx');
    writeFileSync(
      a,
      "import { useVirtualizer } from '@tanstack/react-virtual';\nexport const a = 1;\n",
    );
    expect(arkReach([a])).toEqual([{ entry: a, chain: [a, '@tanstack/react-virtual'] }]);
  });

  for (const spec of [
    '@internationalized/date',
    '@react-aria/datepicker',
    'react-aria',
    '@react-stately/datepicker',
    'react-stately',
    '@react-types/shared',
    'date-fns',
    '@date-fns/tz',
    'date-fns-tz',
    'dayjs',
    'moment',
    'moment-timezone',
    'luxon',
    '@js-joda/core',
    '@js-temporal/polyfill',
    'temporal-polyfill',
  ]) {
    it(`flags the date library '${spec}'`, () => {
      const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
      const a = join(dir, 'a.ts');
      writeFileSync(a, `import { x } from '${spec}';\nexport const a = x;\n`);
      expect(arkReach([a])).toEqual([{ entry: a, chain: [a, spec] }]);
    });
  }

  it('flags a type-only date library import', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
    const a = join(dir, 'a.ts');
    writeFileSync(
      a,
      "import type { DateValue } from '@internationalized/date';\nexport type Y = DateValue;\n",
    );
    expect(arkReach([a])).toEqual([{ entry: a, chain: [a, '@internationalized/date'] }]);
  });

  it('follows a type-only edge to a type-only date library import', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
    const a = join(dir, 'a.ts');
    const b = join(dir, 'b.ts');
    writeFileSync(a, "import type { P } from './b';\nexport type Y = P;\n");
    writeFileSync(
      b,
      "import type { DateValue } from '@internationalized/date';\nexport type P = DateValue;\n",
    );
    expect(arkReach([a])).toEqual([{ entry: a, chain: [a, b, '@internationalized/date'] }]);
  });

  it('does not check Ark below a type-only edge', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
    const a = join(dir, 'a.ts');
    const b = join(dir, 'b.ts');
    writeFileSync(a, "import type { P } from './b';\nexport type Y = P;\n");
    writeFileSync(b, "import { X } from '@ark-ui/react';\nexport type P = typeof X;\n");
    expect(arkReach([a])).toEqual([]);
  });

  it('does not flag look-alike names', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
    const a = join(dir, 'a.ts');
    writeFileSync(
      a,
      "import { x } from 'react-aria-like';\nimport { y } from 'react-dom';\nexport const a = [x, y];\n",
    );
    expect(DATE_LIBS.test('react-aria-like')).toBe(false);
    expect(arkReach([a])).toEqual([]);
  });

  it('skips type-only Ark imports', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
    mkdirSync(dir, { recursive: true });
    const a = join(dir, 'a.ts');
    writeFileSync(a, "import type { X } from '@ark-ui/react';\nexport type Y = X;\n");
    expect(arkReach([a])).toEqual([]);
  });
});

describe('no-Ark gate', () => {
  it('no lab or behaviors module reaches Ark, Zag, @tanstack/react-virtual or a date library', () => {
    const lab = sources(join(SRC, 'lab'));
    const behaviors = sources(BEHAVIORS);
    // A moved root would pass on no sources.
    expect(lab.length).toBeGreaterThanOrEqual(900);
    expect(behaviors.length).toBeGreaterThanOrEqual(300);
    const hits = arkReach([...lab, ...behaviors]);
    expect(hits.map(h => h.chain.join('\n  -> '))).toEqual([]);
  });
});
