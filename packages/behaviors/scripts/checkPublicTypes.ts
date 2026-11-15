/** Fails when a built .d.ts leaks a headless-library import into the public types. */

import { globSync } from 'glob';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const FORBIDDEN = /@zag-js|@ark-ui|@radix-ui|react-aria|@react-stately\//;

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

if (hits.length > 0) {
  process.stderr.write(`check:types: forbidden imports in public types:\n${hits.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write(`check:types: ${files.length} .d.ts files clean\n`);
