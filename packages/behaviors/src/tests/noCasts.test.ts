// Gate: no type casts anywhere in the package (src, stories, scripts, .storybook, and the code
// in guides/ and skills/), tests and stories included. What counts as a cast, laundered forms
// included: `scripts/castScan.ts`. Babel parses the files: TypeScript 7 has no JS API.

import { createRequire } from 'node:module';
import { resolve } from 'node:path';

import { describe, expect, it } from '@rstest/core';

import {
  type Allowed,
  castsInAst,
  fragmentCasts,
  judge,
  PLANTED,
  scan,
} from '../../scripts/castScan';
import { isRecord } from '../kernel/narrow';

const ROOT = resolve(__dirname, '../..');
const DIRS = ['src', 'stories', 'scripts', '.storybook', 'guides', 'skills'];

/** The casts left, each with why. Shrink-only: an entry no cast matches fails the gate. */
const ALLOWED: Allowed[] = [
  {
    at: 'src/kernel/controller.ts',
    kind: 'as',
    count: 1,
    why: "a Proxy that forwards to whatever api attaches can't be typed `Api` without an API decision",
  },
  {
    at: 'src/kernel/source.ts',
    kind: 'as',
    count: 2,
    why: '`createDetails`: one object for every reason; callers hold an `Event` for a reason and `checkEvent` checks the pair in development',
  },
  {
    at: 'src/kernel/types.ts',
    kind: 'bivariance',
    count: 3,
    why: 'slot handlers, slot focus and agent adapters: a primitive with a concrete `A` must fit `Primitive<O, S, unknown, unknown>`',
  },
  {
    at: 'src/agent/agent.ts',
    kind: 'bivariance',
    count: 1,
    why: "a step's arguments (the model's) reach the adapter unchecked: checking them needs each of ~80 adapters to narrow its own",
  },
  {
    at: 'src/react/createParts.tsx',
    kind: 'bivariance',
    count: 1,
    why: "a slot's `keydown` handler gets the event React's `onKeyDown` brings: REACT_EVENTS ties the event to its type",
  },
  {
    at: 'src/testing/mount.ts',
    kind: 'bivariance',
    count: 1,
    why: 'as createParts: the DOM dispatches a listener only the events of the type it was added for',
  },
  {
    at: 'src/behaviors/motion/disclosure.ts',
    kind: 'bivariance',
    count: 1,
    why: "`Key` is a field a `string[]` can be written to (`FieldOf`), which TS can't see through `S[Key]`",
  },
  {
    at: 'src/collections/listboxControl.ts',
    kind: 'bivariance',
    count: 1,
    why: "a component's narrower `value` (a combobox's) takes what lands here, its items' own values (R333)",
  },
  {
    at: 'src/react/createParts.tsx',
    kind: 'free-generic',
    count: 1,
    why: "`isParts`: a mapped type over runtime-built keys; it checks each slot's component, the props are the primitive's",
  },
  {
    at: 'src/rstest-env.d.ts',
    kind: 'any',
    count: 1,
    why: "interface merging must repeat @rstest/core's `Matchers<T = any>` exactly",
  },
];

// Babel has no types in this package: its exports are read as unknown and checked.
const load = createRequire(__filename);
const babel: unknown = load('@babel/core');
const parseSync = isRecord(babel) ? babel.parseSync : undefined;

function parse(code: string, filename: string): unknown {
  if (typeof parseSync !== 'function') throw new Error('@babel/core has no parseSync');
  const ast: unknown = parseSync(code, {
    filename,
    babelrc: false,
    configFile: false,
    presets: [[load.resolve('@babel/preset-typescript'), { allowDeclareFields: true }]],
  });
  return ast;
}

const castsIn = (code: string, filename: string) => castsInAst(parse(code, filename));

describe('no casts (behaviors)', () => {
  it('finds every kind of cast, and leaves `as const`, `satisfies` and renames alone', () => {
    expect(castsIn(PLANTED.code, 'planted.ts')).toEqual(PLANTED.casts);
    expect(castsIn('const p = <div>{value!}</div>;', 'planted.tsx')).toEqual([
      { line: 1, kind: 'non-null' },
    ]);
  });

  it('reads a fence that does not parse line by line', () => {
    const fragment = [
      '  bind: (el, ctx) => ctx.api.bindInput(el as HTMLInputElement),',
      '  depth: rows[index]!.depth,',
      '  // @ts-expect-error a note',
      '  value: (event.target as any).value,',
      "  ok: x !== y && s === 'as Text' && done(), // as Comment",
      '  keys: KEYS as const,',
    ].join('\n');
    expect(fragmentCasts(fragment)).toEqual([
      { line: 1, kind: 'as' },
      { line: 2, kind: 'non-null' },
      { line: 3, kind: 'ts-comment' },
      { line: 4, kind: 'as' },
    ]);
  });

  it('the package has none', () => {
    const { counts, casts } = judge(scan(ROOT, DIRS, parse), ALLOWED);
    expect(counts).toEqual(ALLOWED.map(entry => entry.count));
    expect(casts).toEqual([]);
  });
});
