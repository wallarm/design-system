// The cast scanner both no-casts gates share (behaviors' `src/tests/noCasts.test.ts`, the DS lab's
// `src/lab/tests/noCasts.test.ts`): each gives its own Babel parse, dirs and allowlist. A cast is
// `x as T` (but `as const`), `<T>x`, a non-null `x!`, a definite assignment (`let a!: T`, a class
// field `b!: T`), the `any` type and a `@ts-` suppression comment. Two laundered forms count too:
// `bivariance`, a one-method type literal indexed by its method (`{ m(x: T): R }['m']`), whose
// bivariant params let a narrower function pass for a wider one; and `free-generic`, a function's
// type parameter that only its return type (or type predicate) names, so the caller picks what it
// claims. Code fences (```ts, ```tsx) in Markdown and MDX are scanned as code; plain JavaScript
// only for suppressions and `@type {any}`. Self-contained: the DS gate imports it by path.

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export type Cast = { line: number; kind: string };
export type Found = Cast & { at: string };
export type Parse = (code: string, filename: string) => unknown;

type Node = Record<PropertyKey, unknown>;
const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null;

const SUPPRESSION = new RegExp(`@ts-${'(ignore|expect-error|nocheck)'}\\b`);
const ANY_JSDOC = new RegExp(`@type\\s*\\{\\s*${'any'}\\s*\\}`);

const lineOf = (node: Node) => {
  const { loc } = node;
  const start = isNode(loc) ? loc.start : undefined;
  return isNode(start) && typeof start.line === 'number' ? start.line : 0;
};

const isAsConst = (node: Node) => {
  const annotation = node.typeAnnotation;
  if (!isNode(annotation) || annotation.type !== 'TSTypeReference') return false;
  const name = annotation.typeName;
  return isNode(name) && name.type === 'Identifier' && name.name === 'const';
};

const isBivariance = (node: Node) => {
  const object = node.objectType;
  if (!isNode(object) || object.type !== 'TSTypeLiteral' || !Array.isArray(object.members)) {
    return false;
  }
  const [only, ...rest] = object.members;
  return rest.length === 0 && isNode(only) && only.type === 'TSMethodSignature';
};

const FUNCTIONS = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'TSDeclareFunction',
  'ClassMethod',
  'ObjectMethod',
]);

/** The names every type reference under `value` uses. */
function namesIn(value: unknown, into = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const each of value) namesIn(each, into);
    return into;
  }
  if (!isNode(value)) return into;
  if (value.type === 'TSTypeReference' && isNode(value.typeName)) {
    const { name } = value.typeName;
    if (typeof name === 'string') into.add(name);
  }
  for (const [key, child] of Object.entries(value)) if (key !== 'loc') namesIn(child, into);
  return into;
}

// A function's own type parameter that none of its parameters name, claimed by its type predicate
// or returned bare (`<T>(x: unknown): T`): the caller picks what it claims. A factory that returns
// a typed container (`createStore<S>(): Store<S>`) is a typed constructor, not a claim.
const isFreeGeneric = (node: Node) => {
  const own = isNode(node.typeParameters) ? node.typeParameters.params : undefined;
  const returned = isNode(node.returnType) ? node.returnType.typeAnnotation : undefined;
  if (!Array.isArray(own) || !own.length || !isNode(returned)) return false;
  const used = namesIn(node.params);
  // A type parameter's name is a string in the TypeScript AST and Babel 7, an Identifier in Babel 8.
  const nameOf = (param: unknown) => {
    const name = isNode(param) ? param.name : null;
    if (typeof name === 'string') return name;
    return isNode(name) && typeof name.name === 'string' ? name.name : null;
  };
  const free = new Set(
    own.flatMap(param => {
      const name = nameOf(param);
      return name !== null && !used.has(name) ? [name] : [];
    }),
  );
  if (returned.type === 'TSTypePredicate') {
    return [...namesIn(returned.typeAnnotation)].some(name => free.has(name));
  }
  const name = isNode(returned.typeName) ? returned.typeName.name : undefined;
  return returned.type === 'TSTypeReference' && typeof name === 'string' && free.has(name);
};

/** What kind of cast `node` is, if any. */
function castKind(node: Node): string | undefined {
  if (node.type === 'TSAsExpression') return isAsConst(node) ? undefined : 'as';
  if (node.type === 'TSTypeAssertion') return 'angle-bracket';
  if (node.type === 'TSNonNullExpression') return 'non-null';
  if (node.type === 'TSAnyKeyword') return 'any';
  if (node.type === 'TSIndexedAccessType' && isBivariance(node)) return 'bivariance';
  if (typeof node.type === 'string' && FUNCTIONS.has(node.type) && isFreeGeneric(node)) {
    return 'free-generic';
  }
  if (node.definite === true) return 'definite';
  return undefined;
}

/** Every cast in a parsed TypeScript source, by line and kind. */
export function castsInAst(ast: unknown): Cast[] {
  const found: Cast[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const each of value) visit(each);
      return;
    }
    if (!isNode(value)) return;
    const kind = castKind(value);
    if (kind) found.push({ line: lineOf(value), kind });
    for (const [key, child] of Object.entries(value)) {
      if (key !== 'loc' && key !== 'leadingComments' && key !== 'trailingComments') visit(child);
    }
  };
  visit(isNode(ast) ? ast.program : undefined);
  const comments = isNode(ast) && Array.isArray(ast.comments) ? ast.comments : [];
  for (const comment of comments) {
    if (isNode(comment) && typeof comment.value === 'string' && SUPPRESSION.test(comment.value)) {
      found.push({ line: lineOf(comment), kind: 'ts-comment' });
    }
  }
  return found.sort((a, b) => a.line - b.line);
}

/** The TypeScript code fences of a Markdown or MDX file, each with the line its code starts on. */
export function fences(markdown: string): { code: string; line: number; tsx: boolean }[] {
  const found: { code: string; line: number; tsx: boolean }[] = [];
  const lines = markdown.split('\n');
  let open: { lang: string; line: number; body: string[] } | undefined;
  lines.forEach((text, index) => {
    const fence = /^\s*```(\S*)/.exec(text);
    if (!open) {
      if (fence) open = { lang: fence[1] ?? '', line: index + 2, body: [] };
      return;
    }
    if (!fence) {
      open.body.push(text);
      return;
    }
    if (/^(ts|tsx|typescript|jsx)$/.test(open.lang)) {
      found.push({
        code: open.body.join('\n'),
        line: open.line,
        tsx: open.lang !== 'ts' && open.lang !== 'typescript',
      });
    }
    open = undefined;
  });
  return found;
}

const FRAGMENT: [RegExp, string][] = [
  [/\bas\s+(?!const\b)[A-Za-z_$({[]/, 'as'],
  [/[\w)\]]!(?=[.[(,;)\s]|$)/, 'non-null'],
  [/:\s*any\b|<any>/, 'any'],
];

/** Casts in a fence that doesn't parse, line by line (no `//` comments, no strings). */
export function fragmentCasts(code: string): Cast[] {
  return code.split('\n').flatMap((text, index) => {
    if (SUPPRESSION.test(text)) return [{ line: index + 1, kind: 'ts-comment' }];
    const bare = text.replace(/\/\/.*$/, '').replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""');
    return FRAGMENT.filter(([pattern]) => pattern.test(bare)).map(([, kind]) => ({
      line: index + 1,
      kind,
    }));
  });
}

/** Every cast in one file: TypeScript, Markdown / MDX fences, or plain JavaScript. */
export function castsInFile(path: string, parse: Parse): Cast[] {
  const code = readFileSync(path, 'utf8');
  if (/\.(md|mdx)$/.test(path)) {
    return fences(code).flatMap(fence => {
      let ast: unknown;
      try {
        ast = parse(fence.code, fence.tsx ? 'fence.tsx' : 'fence.ts');
      } catch {
        // A fragment (object members, an elided `…`) that doesn't parse: read it line by line.
        return fragmentCasts(fence.code).map(cast => ({
          ...cast,
          line: cast.line + fence.line - 1,
        }));
      }
      return castsInAst(ast).map(cast => ({ ...cast, line: cast.line + fence.line - 1 }));
    });
  }
  if (/\.(js|cjs|mjs|jsx)$/.test(path)) {
    return code.split('\n').flatMap((text, index) => {
      if (SUPPRESSION.test(text)) return [{ line: index + 1, kind: 'ts-comment' }];
      return ANY_JSDOC.test(text) ? [{ line: index + 1, kind: 'any' }] : [];
    });
  }
  return castsInAst(parse(code, path));
}

const SKIP = /^(node_modules|dist|storybook-static|\.turbo)$/;
const SCANNED = /\.(ts|tsx|mts|cts|md|mdx|js|cjs|mjs|jsx)$/;

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return SKIP.test(entry.name) ? [] : files(path);
    return SCANNED.test(entry.name) ? [path] : [];
  });

/** Every cast under `dirs` of `root`, by file (relative to `root`), line and kind. */
export function scan(root: string, dirs: string[], parse: Parse): Found[] {
  return dirs
    .flatMap(dir => files(join(root, dir)))
    .flatMap(path => castsInFile(path, parse).map(cast => ({ at: relative(root, path), ...cast })));
}

/** A cast the gate lets through, with why: shrink-only, so an entry no cast matches fails. */
export interface Allowed {
  at: string;
  kind: string;
  count: number;
  why: string;
}

/** The casts `allowed` doesn't cover, and each entry's actual count, for the gate to compare. */
export function judge(found: Found[], allowed: Allowed[]): { counts: number[]; casts: string[] } {
  const covers = (cast: Found) =>
    allowed.some(entry => entry.at === cast.at && entry.kind === cast.kind);
  return {
    counts: allowed.map(
      entry => found.filter(cast => cast.at === entry.at && cast.kind === entry.kind).length,
    ),
    casts: found.filter(cast => !covers(cast)).map(({ at, line, kind }) => `${at}:${line} ${kind}`),
  };
}

/** Planted samples and the casts a scanner must find in them, for each gate's self-test. */
export const PLANTED = {
  code: [
    'const a = value as string;',
    'const b = value as unknown as number;',
    'const c = <string>value;',
    'const d = maybe!.length;',
    'let e!: string;',
    'class F { g!: number; }',
    'let h: any;',
    `// @ts-${'expect-error'} planted`,
    'const i = [1] as const;',
    'const j = { k: 1 } satisfies Record<string, number>;',
    "import { l as m } from 'n';",
    'export { m as o };',
    'const p: { run(x: string): void }["run"] = q;',
    'function r<T>(x: unknown): T { return s(x); }',
    'function t<T>(x: unknown): x is T { return true; }',
    'function u<T>(x: T | null): T { return v(x); }',
  ].join('\n'),
  casts: [
    { line: 1, kind: 'as' },
    { line: 2, kind: 'as' },
    { line: 2, kind: 'as' },
    { line: 3, kind: 'angle-bracket' },
    { line: 4, kind: 'non-null' },
    { line: 5, kind: 'definite' },
    { line: 6, kind: 'definite' },
    { line: 7, kind: 'any' },
    { line: 8, kind: 'ts-comment' },
    { line: 13, kind: 'bivariance' },
    { line: 14, kind: 'free-generic' },
    { line: 15, kind: 'free-generic' },
  ],
};
