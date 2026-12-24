import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';

// Gate (X-01, R229): each source imports only its own layer or lower ones. Type-only imports
// count: they are erased at runtime but still couple the public types.
import { describe, expect, it } from '@rstest/core';

import { importsOf, resolveImport } from './tests/imports';

const BEHAVIORS_SRC = __dirname;
const LAB = resolve(__dirname, '../../design-system/src/lab');

/** R229 ranks by top-level directory of `src`; the root `index.ts` sits with the primitives. */
const RANKS: Record<string, number> = {
  kernel: 0,
  behaviors: 1,
  collections: 1,
  text: 1,
  date: 1,
  geometry: 1,
  image: 1,
  primitives: 2,
  testing: 2,
  agent: 2,
  'index.ts': 2,
  react: 3,
};

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });

/** `package.json` `imports` the gate follows, by their `development` target (R323). */
const SUBPATHS: Record<string, string> = { '#dev': 'kernel/dev.ts' };

/** The file a specifier points at: a `SUBPATHS` key maps into `src`, a relative one resolves. */
const targetOf = (src: string, file: string, spec: string): string | undefined => {
  const subpath = SUBPATHS[spec];
  return subpath ? join(src, subpath) : resolveImport(file, spec);
};

const top = (rel: string) => rel.split(sep)[0] ?? '';
const posix = (rel: string) => rel.split(sep).join('/');

/** Every layer problem under `src`, as `from -> to: reason`. */
const layerProblems = (src: string): string[] => {
  const problems: string[] = [];
  for (const file of files(src)) {
    const from = relative(src, file);
    // Exempt (R229): tests, ambient declarations, test-only helpers and the adapter contract.
    if (/\.test\./.test(from) || from.endsWith('.d.ts') || /^(tests|contract)$/.test(top(from))) {
      continue;
    }
    const rank = RANKS[top(from)];
    if (rank === undefined) {
      problems.push(`${posix(from)} -> ${posix(from)}: no layer`);
      continue;
    }
    for (const { spec, typeOnly } of importsOf(file)) {
      const problem = (to: string, reason: string) =>
        problems.push(`${posix(from)} -> ${to}: ${reason}`);
      if (!spec.startsWith('.') && !(spec in SUBPATHS)) {
        if (/^@wallarm-org\/design-system(\/|$)/.test(spec)) problem(spec, 'imports design-system');
        else if (/^@wallarm-org\/behaviors(\/|$)/.test(spec)) problem(spec, 'self-import');
        else if (/^react(-dom)?(\/|$)/.test(spec) && rank < 3) problem(spec, 'react below rank 3');
        continue;
      }
      if (spec.startsWith('.')) {
        const raw = relative(src, resolve(dirname(file), spec));
        if (raw.startsWith('..')) {
          problem(posix(raw), 'leaves src');
          continue;
        }
      }
      const target = targetOf(src, file, spec);
      if (!target) continue;
      const to = relative(src, target);
      // Runtime code reaches the development checks only through `#dev`, so production bundles
      // resolve the stub instead. Type-only imports are erased and may name `dev.ts`.
      if (spec.startsWith('.') && !typeOnly && posix(to) === 'kernel/dev.ts') {
        problem(posix(to), 'imports kernel/dev directly, use #dev');
      }
      const toRank = RANKS[top(to)];
      if (top(to) === 'testing' && top(from) !== 'testing') problem(posix(to), 'imports testing');
      else if (toRank === undefined) problem(posix(to), 'no layer');
      else if (toRank > rank) problem(posix(to), 'higher layer');
    }
  }
  return problems;
};

/** Lab files that reach behaviors `src` by a relative path instead of the package entries. */
const labRelativeImports = (lab: string, behaviorsSrc: string): string[] =>
  files(lab).flatMap(file =>
    importsOf(file).flatMap(({ spec }) => {
      const target = resolveImport(file, spec);
      const to = target && relative(behaviorsSrc, target);
      return to && !to.startsWith('..') ? [`${posix(relative(lab, file))} -> ${posix(to)}`] : [];
    }),
  );

const temp = (tree: Record<string, string>): string => {
  const dir = mkdtempSync(join(tmpdir(), 'layers-'));
  for (const [path, code] of Object.entries(tree)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), code);
  }
  return dir;
};

/** Known problems (problem → reason). Shrink-only: each key must still be produced. */
const ALLOWED: Record<string, string> = {};

describe('layerProblems', () => {
  it('flags an upward import', () => {
    const src = temp({
      'kernel/a.ts': "import { b } from '../behaviors/b';\n",
      'behaviors/b.ts': 'export const b = 1;\n',
    });
    expect(layerProblems(src)).toEqual(['kernel/a.ts -> behaviors/b.ts: higher layer']);
  });

  it('flags a type-only upward import', () => {
    const src = temp({
      'primitives/p/pPrimitive.ts': "import type { X } from '../../react/x';\n",
      'react/x.ts': 'export type X = 1;\n',
    });
    expect(layerProblems(src)).toEqual(['primitives/p/pPrimitive.ts -> react/x.ts: higher layer']);
  });

  it('allows lateral and downward imports', () => {
    const src = temp({
      'behaviors/a.ts': "export { t } from '../text/t';\nimport { k } from '../kernel/k';\n",
      'text/t.ts': 'export const t = 1;\n',
      'kernel/k.ts': 'export const k = 1;\n',
    });
    expect(layerProblems(src)).toEqual([]);
  });

  it('flags react below rank 3, testing from production code, design-system, self-imports and unranked dirs', () => {
    const src = temp({
      'primitives/p/x.ts': "import { useState } from 'react';\n",
      'behaviors/a.ts':
        "import { t } from '../testing/t';\nimport { B } from '@wallarm-org/design-system';\nimport { c } from '@wallarm-org/behaviors/react';\n",
      'testing/t.ts': 'export const t = 1;\n',
      'misc/x.ts': 'export const x = 1;\n',
      'x.d.ts': "declare const y: import('./react/r').R;\n",
    });
    expect(layerProblems(src).sort()).toEqual([
      'behaviors/a.ts -> @wallarm-org/behaviors/react: self-import',
      'behaviors/a.ts -> @wallarm-org/design-system: imports design-system',
      'behaviors/a.ts -> testing/t.ts: imports testing',
      'misc/x.ts -> misc/x.ts: no layer',
      'primitives/p/x.ts -> react: react below rank 3',
    ]);
  });

  it('resolves a .js specifier to its .ts source', () => {
    const src = temp({
      'kernel/a.ts': "import { r } from '../react/r.js';\n",
      'react/r.ts': 'export const r = 1;\n',
    });
    expect(layerProblems(src)).toEqual(['kernel/a.ts -> react/r.ts: higher layer']);
  });

  it('#dev resolves to kernel/dev.ts', () => {
    const src = temp({
      'kernel/k.ts':
        "import { DEV } from '#dev';\nimport { devWarn } from './dev';\nimport type { D } from './dev';\n",
      'kernel/dev.ts': 'export const DEV = true;\n',
    });
    expect(targetOf(src, join(src, 'kernel/k.ts'), '#dev')).toBe(join(src, 'kernel/dev.ts'));
    expect(layerProblems(src)).toEqual([
      'kernel/k.ts -> kernel/dev.ts: imports kernel/dev directly, use #dev',
    ]);
  });

  it('flags an import that leaves src', () => {
    const src = temp({ 'kernel/a.ts': "import { x } from '../../x';\n" });
    expect(layerProblems(src)).toEqual(['kernel/a.ts -> ../x: leaves src']);
  });

  it('flags a lab file reaching behaviors src by a relative path', () => {
    const root = temp({
      'ds/lab/a.tsx':
        "import { k } from '../../behaviors/src/kernel/k';\nimport { j } from '../../behaviors/src/kernel/j.js';\n",
      'behaviors/src/kernel/j.ts': 'export const j = 1;\n',
      'behaviors/src/kernel/k.ts': 'export const k = 1;\n',
    });
    expect(labRelativeImports(join(root, 'ds/lab'), join(root, 'behaviors/src'))).toEqual([
      'a.tsx -> kernel/k.ts',
      'a.tsx -> kernel/j.ts',
    ]);
  });
});

describe('layer gate', () => {
  const problems = layerProblems(BEHAVIORS_SRC);

  it('behaviors src has no layer problems beyond ALLOWED', () => {
    expect(problems.filter(p => !(p in ALLOWED))).toEqual([]);
  });

  it('every ALLOWED entry is still produced (shrink-only)', () => {
    expect(Object.keys(ALLOWED).filter(p => !problems.includes(p))).toEqual([]);
  });

  it('no lab file reaches behaviors src by a relative path', () => {
    expect(labRelativeImports(LAB, BEHAVIORS_SRC)).toEqual([]);
  });
});
