// Gate: no type casts in the lab (src/lab) and the DS recipes (src/recipes), tests, fixtures and
// stories included. A cast is `x as T` (but `as const`), `<T>x`, a non-null `x!`, a definite
// assignment (`let a!: T`, a class field `b!: T`), the `any` type and a `@ts-` suppression
// comment. Babel parses the files: TypeScript 7 has no JS API.

import { parse as babelParse } from '@babel/parser';
import { describe, expect, it } from '@rstest/core';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

// The package root: `src/lab` and `src/recipes` are scanned.
const ROOT = resolve(__dirname, '../../..');
const DIRS = ['src/lab', 'src/recipes'];

type Cast = { line: number; kind: string };

const isRecord = (value: unknown): value is Record<PropertyKey, unknown> =>
  typeof value === 'object' && value !== null;

function parse(code: string, filename: string): unknown {
  return babelParse(code, {
    sourceType: 'module',
    plugins: filename.endsWith('x') ? ['typescript', 'jsx'] : ['typescript'],
  });
}

const SUPPRESSION = new RegExp(`@ts-${'(ignore|expect-error|nocheck)'}\\b`);

const lineOf = (node: Record<PropertyKey, unknown>) => {
  const { loc } = node;
  const start = isRecord(loc) ? loc.start : undefined;
  return isRecord(start) && typeof start.line === 'number' ? start.line : 0;
};

const isAsConst = (node: Record<PropertyKey, unknown>) => {
  const annotation = node.typeAnnotation;
  if (!isRecord(annotation) || annotation.type !== 'TSTypeReference') return false;
  const name = annotation.typeName;
  return isRecord(name) && name.type === 'Identifier' && name.name === 'const';
};

/** What kind of cast `node` is, if any. */
function castKind(node: Record<PropertyKey, unknown>): string | undefined {
  if (node.type === 'TSAsExpression') return isAsConst(node) ? undefined : 'as';
  if (node.type === 'TSTypeAssertion') return 'angle-bracket';
  if (node.type === 'TSNonNullExpression') return 'non-null';
  if (node.type === 'TSAnyKeyword') return 'any';
  if (node.definite === true) return 'definite';
  return undefined;
}

/** Every cast in a TypeScript source, by line and kind. */
export function castsIn(code: string, filename: string): Cast[] {
  const ast = parse(code, filename);
  const found: Cast[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const each of value) visit(each);
      return;
    }
    if (!isRecord(value)) return;
    const kind = typeof value.type === 'string' ? castKind(value) : undefined;
    if (kind) found.push({ line: lineOf(value), kind });
    for (const [key, child] of Object.entries(value)) {
      if (key !== 'loc' && key !== 'leadingComments' && key !== 'trailingComments') visit(child);
    }
  };
  const program = isRecord(ast) ? ast.program : undefined;
  visit(program);
  const comments = isRecord(ast) && Array.isArray(ast.comments) ? ast.comments : [];
  for (const comment of comments) {
    if (isRecord(comment) && typeof comment.value === 'string' && SUPPRESSION.test(comment.value))
      found.push({ line: lineOf(comment), kind: 'ts-comment' });
  }
  return found.sort((a, b) => a.line - b.line);
}

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory())
      return /^(node_modules|dist|storybook-static)$/.test(entry.name) ? [] : sources(path);
    return /\.(ts|tsx|mts|cts)$/.test(entry.name) && !entry.name.endsWith('.d.ts') ? [path] : [];
  });

describe('no casts (lab and recipes)', () => {
  it('finds every kind of cast, and leaves `as const`, `satisfies` and renames alone', () => {
    const suppress = `// @ts-${'expect-error'} planted`;
    const planted = [
      'const a = value as string;',
      'const b = value as unknown as number;',
      'const c = <string>value;',
      'const d = maybe!.length;',
      'let e!: string;',
      'class F { g!: number; }',
      'let h: any;',
      suppress,
      'const i = [1] as const;',
      'const j = { k: 1 } satisfies Record<string, number>;',
      "import { l as m } from 'n';",
      'export { m as o };',
    ].join('\n');
    expect(castsIn(planted, 'planted.ts')).toEqual([
      { line: 1, kind: 'as' },
      { line: 2, kind: 'as' },
      { line: 2, kind: 'as' },
      { line: 3, kind: 'angle-bracket' },
      { line: 4, kind: 'non-null' },
      { line: 5, kind: 'definite' },
      { line: 6, kind: 'definite' },
      { line: 7, kind: 'any' },
      { line: 8, kind: 'ts-comment' },
    ]);
    expect(castsIn('const p = <div>{value!}</div>;', 'planted.tsx')).toEqual([
      { line: 1, kind: 'non-null' },
    ]);
  });

  it('the lab and the recipes have none', () => {
    const found = DIRS.flatMap(dir => sources(join(ROOT, dir))).flatMap(path => {
      const at = relative(ROOT, path);
      return castsIn(readFileSync(path, 'utf8'), path).map(cast => ({ at, ...cast }));
    });
    const casts = found.map(({ at, line, kind }) => `${at}:${line} ${kind}`);
    expect(casts).toEqual([]);
  });
});
