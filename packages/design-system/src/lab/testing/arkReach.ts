// Node-only test helper: follows static imports from entry files and reports chains that reach a
// forbidden package. Regex-based on purpose, the repo has no parser dependency for this.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const BEHAVIORS_SRC = resolve(__dirname, '../../../../behaviors/src');
const WORKSPACE: Record<string, string> = {
  '@wallarm-org/behaviors': `${BEHAVIORS_SRC}/index.ts`,
  '@wallarm-org/behaviors/react': `${BEHAVIORS_SRC}/react/index.ts`,
  '@wallarm-org/behaviors/testing': `${BEHAVIORS_SRC}/testing/index.ts`,
};

const STATIC = /\b(import|export)\s+(type\s+)?(?:[^'";]*?\sfrom\s*|\s*)(['"])([^'"]+)\3/g;
const DYNAMIC = /\bimport\(\s*(['"])([^'"]+)\1\s*\)/g;

/**
 * R167: date libraries, matched as prefixes (`date-fns-tz`, `moment-timezone`) and on every
 * specifier, type-only included: a stray `import type { DateValue }` leaks one into public types.
 */
export const DATE_LIBS =
  /^(@internationalized\/|@react-aria\/|react-aria(\/|$)|@react-stately\/|react-stately(\/|$)|@react-types\/|date-fns|@date-fns\/|dayjs|moment|luxon|@js-joda\/|js-joda|@js-temporal\/|temporal-polyfill)/;

/** Every import specifier of a file, each with whether it is type-only. */
const specifiers = (file: string): { spec: string; typeOnly: boolean }[] => {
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

const resolveRelative = (from: string, spec: string): string | undefined => {
  const base = resolve(dirname(from), spec);
  const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`];
  return candidates.find(c => existsSync(c) && statSync(c).isFile());
};

/**
 * Each entry file whose imports reach a forbidden package, with the chain that got there.
 * `forbidden` is checked on static, non-type imports; `forbiddenAll` on every import, type-only
 * included. A type-only edge is followed too, but below it only `forbiddenAll` is checked: a
 * type re-exported from a module that type-imports a date library still leaks it.
 */
export function arkReach(
  entries: string[],
  // R99: `@tanstack/react-virtual` too; the lab windows lists with the kernel virtualizer.
  forbidden: RegExp = /^(@(ark-ui|zag-js)\/|@tanstack\/react-virtual(\/|$))/,
  forbiddenAll: RegExp = DATE_LIBS,
): { entry: string; chain: string[] }[] {
  // Keys (`T:`/`V:` + file) a finished, hit-free walk explored: nothing forbidden below them.
  const clean = new Set<string>();

  // `typesOnly`: reached through a type-only edge, so only `forbiddenAll` applies. `visited` is
  // per entry and never shrinks, so each key is walked once (plain DFS reachability).
  const walk = (file: string, visited: Set<string>, typesOnly: boolean): string[] | null => {
    const key = `${typesOnly ? 'T' : 'V'}:${file}`;
    if (clean.has(key) || visited.has(key)) return null;
    visited.add(key);
    for (const { spec, typeOnly } of specifiers(file)) {
      if (forbiddenAll.test(spec) || (!typesOnly && !typeOnly && forbidden.test(spec))) {
        return [file, spec];
      }
      const next =
        WORKSPACE[spec] ?? (spec.startsWith('.') ? resolveRelative(file, spec) : undefined);
      if (!next) continue;
      const tail = walk(next, visited, typesOnly || typeOnly);
      if (tail) return [file, ...tail];
    }
    return null;
  };

  return entries.flatMap(entry => {
    const visited = new Set<string>();
    const chain = walk(entry, visited, false);
    // Only a walk that found nothing proves its whole subtree clean.
    if (!chain) for (const key of visited) clean.add(key);
    return chain ? [{ entry, chain }] : [];
  });
}
