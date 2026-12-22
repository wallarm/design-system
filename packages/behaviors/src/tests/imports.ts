// Node-only test helper: the import specifiers of a source file, regex-based like the DS lab's
// `arkReach` (R231: a copy, because behaviors must not import DS, even in tests).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const STATIC = /\b(import|export)\s+(type\s+)?(?:[^'";]*?\sfrom\s*|\s*)(['"])([^'"]+)\3/g;
const DYNAMIC = /\bimport\(\s*(['"])([^'"]+)\1\s*\)/g;

/** Every import specifier of a file (`export … from` and `import()` included), each with whether it is type-only. */
export const importsOf = (file: string): { spec: string; typeOnly: boolean }[] => {
  const code = readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  const found: { spec: string; typeOnly: boolean }[] = [];
  for (const m of code.matchAll(STATIC)) {
    if (m[1] === 'export' && !/\sfrom\s*['"]/.test(m[0])) continue;
    const spec = m[4];
    if (spec) found.push({ spec, typeOnly: Boolean(m[2]) });
  }
  for (const m of code.matchAll(DYNAMIC)) {
    const spec = m[2];
    if (spec) found.push({ spec, typeOnly: false });
  }
  return found;
};

/**
 * The file a relative specifier points at, or `undefined` for a bare or unresolvable one. A `.js`,
 * `.jsx` or `.mjs` specifier also maps to its `.ts`/`.tsx` source, as Bundler resolution does.
 */
export const resolveImport = (from: string, spec: string): string | undefined => {
  if (!spec.startsWith('.')) return undefined;
  const base = resolve(dirname(from), spec);
  const source = base.replace(/\.(m?js|jsx)$/, '');
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}/index.ts`,
    `${base}/index.tsx`,
    `${source}.ts`,
    `${source}.tsx`,
  ];
  return candidates.find(c => existsSync(c) && statSync(c).isFile());
};
