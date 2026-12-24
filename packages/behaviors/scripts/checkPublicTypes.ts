/**
 * Fails when a built .d.ts leaks a headless-library import into the public types,
 * or when the framework-agnostic root entry (`dist/index.{js,d.ts}` and everything it
 * imports) reaches React — React lives only behind `./react`, or when the built DEV flag
 * no longer reads the literal `process.env.NODE_ENV` bundlers replace, or when a built
 * `.js`/`.d.ts` file does not start with the license `BANNER`.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';

import { globSync } from 'glob';

import { BANNER } from './banner';

const ROOT = path.resolve(import.meta.dirname, '..');
const FORBIDDEN = /@zag-js|@ark-ui|@radix-ui|react-aria|@react-stately\/|@tanstack/;

const files = globSync('dist/**/*.d.ts', { cwd: ROOT });
if (files.length === 0) {
  process.stderr.write('check:types: no dist/**/*.d.ts found — run build first\n');
  process.exit(1);
}

const hits = files.flatMap(rel =>
  readFileSync(path.join(ROOT, rel), 'utf8')
    .split('\n')
    .flatMap((line, i) => (FORBIDDEN.test(line) ? [`${rel}:${i + 1}  ${line.trim()}`] : [])),
);

const SPECIFIER = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g;
const REACT = /^react(?:-dom)?(?:\/|$)/;

/** Every bare `react`/`react-dom` import reachable from `entry` through relative imports. */
function reactImports(entry: string): string[] {
  const seen = new Set<string>();
  const found: string[] = [];
  const visit = (rel: string) => {
    if (seen.has(rel)) return;
    seen.add(rel);
    const source = readFileSync(path.join(ROOT, rel), 'utf8');
    for (const [, spec] of source.matchAll(SPECIFIER)) {
      if (REACT.test(spec)) found.push(`${rel} imports '${spec}'`);
      else if (spec.startsWith('.')) {
        const target = path.join(path.dirname(rel), spec);
        visit(rel.endsWith('.d.ts') ? target.replace(/\.js$/, '.d.ts') : target);
      }
    }
  };
  visit(entry);
  return found;
}

hits.push(...reactImports('dist/index.js'), ...reactImports('dist/index.d.ts'));

// Bundlers replace only the literal `process.env.NODE_ENV`; any other read leaves DEV off in browser dev builds.
if (!readFileSync(path.join(ROOT, 'dist/kernel/dev.js'), 'utf8').includes('process.env.NODE_ENV')) {
  hits.push('dist/kernel/dev.js does not read the literal process.env.NODE_ENV');
}

// Every shipped file carries the license line (Apache-2.0 §4 for the ported code).
for (const rel of globSync('dist/**/*.{js,d.ts}', { cwd: ROOT })) {
  if (!readFileSync(path.join(ROOT, rel), 'utf8').startsWith(BANNER)) {
    hits.push(`${rel} does not start with the license banner`);
  }
}

if (hits.length > 0) {
  process.stderr.write(`check:types: failed:\n${hits.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write(`check:types: ${files.length} .d.ts files clean\n`);
