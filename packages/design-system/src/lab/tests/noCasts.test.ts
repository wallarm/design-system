// Gate: no type casts in the lab (src/lab) and the DS recipes (src/recipes), tests, fixtures,
// stories and the code in their docs included. What counts as a cast, laundered forms included:
// behaviors' `scripts/castScan.ts`, the scanner both gates share. Babel parses the files:
// TypeScript 7 has no JS API.

import { resolve } from 'node:path';

import { parse as babelParse } from '@babel/parser';
import { describe, expect, it } from '@rstest/core';

import {
  type Allowed,
  castsInAst,
  judge,
  PLANTED,
  scan,
} from '../../../../behaviors/scripts/castScan';

// The package root: `src/lab` and `src/recipes` are scanned.
const ROOT = resolve(__dirname, '../../..');
const DIRS = ['src/lab', 'src/recipes'];

/** The casts left, each with why. Shrink-only: an entry no cast matches fails the gate. */
const ALLOWED: Allowed[] = [];

function parse(code: string, filename: string): unknown {
  return babelParse(code, {
    sourceType: 'module',
    plugins: filename.endsWith('x') ? ['typescript', 'jsx'] : ['typescript'],
  });
}

const castsIn = (code: string, filename: string) => castsInAst(parse(code, filename));

describe('no casts (lab and recipes)', () => {
  it('finds every kind of cast, and leaves `as const`, `satisfies` and renames alone', () => {
    expect(castsIn(PLANTED.code, 'planted.ts')).toEqual(PLANTED.casts);
    expect(castsIn('const p = <div>{value!}</div>;', 'planted.tsx')).toEqual([
      { line: 1, kind: 'non-null' },
    ]);
  });

  it('the lab and the recipes have none', () => {
    const { counts, casts } = judge(scan(ROOT, DIRS, parse), ALLOWED);
    expect(counts).toEqual(ALLOWED.map(entry => entry.count));
    expect(casts).toEqual([]);
  });
});
