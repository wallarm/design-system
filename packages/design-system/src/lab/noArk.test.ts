// Gate: lab and behaviors code must never reach Ark or Zag, directly or through a DS module.

import { describe, expect, it } from '@rstest/core';
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { arkReach } from './testing/arkReach';

const SRC = resolve(__dirname, '..');
const BEHAVIORS = resolve(__dirname, '../../../behaviors/src');

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'testing' ? [] : sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.(test|stories)\./.test(entry.name) ? [path] : [];
  });

describe('arkReach', () => {
  it('flags a chain through a relative import', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
    const [a, b] = ['a.ts', 'b.ts'].map(name => join(dir, name));
    writeFileSync(a, "import { x } from './b';\nexport const a = x;\n");
    writeFileSync(b, "import { Menu } from '@ark-ui/react/menu';\nexport const x = Menu;\n");
    expect(arkReach([a])).toEqual([{ entry: a, chain: [a, b, '@ark-ui/react/menu'] }]);
  });

  it('skips type-only imports', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ark-reach-'));
    mkdirSync(dir, { recursive: true });
    const a = join(dir, 'a.ts');
    writeFileSync(a, "import type { X } from '@ark-ui/react';\nexport type Y = X;\n");
    expect(arkReach([a])).toEqual([]);
  });
});

describe('no-Ark gate', () => {
  it('no lab or behaviors module reaches Ark', () => {
    const hits = arkReach([...sources(join(SRC, 'lab')), ...sources(BEHAVIORS)]);
    expect(hits.map(h => h.chain.join('\n  -> '))).toEqual([]);
  });
});
