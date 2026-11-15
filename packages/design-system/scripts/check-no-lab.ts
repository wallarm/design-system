/**
 * Fails when the Behaviors Lab reaches the published build: `dist/lab` exists, or a
 * built file imports `@wallarm-org/behaviors` (a devDependency only the lab uses).
 *
 * Usage: pnpm build && pnpm check:no-lab
 */

import { globSync } from 'glob';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const DIST = path.resolve(import.meta.dirname, '../dist');

if (!existsSync(DIST)) {
  process.stderr.write('check:no-lab: no dist found — run build first\n');
  process.exit(1);
}

const hits = globSync('**/*.{js,d.ts}', { cwd: DIST })
  .filter(rel => readFileSync(path.join(DIST, rel), 'utf8').includes('@wallarm-org/behaviors'))
  .map(rel => `dist/${rel} imports @wallarm-org/behaviors`);
if (existsSync(path.join(DIST, 'lab'))) hits.unshift('dist/lab exists');

if (hits.length > 0) {
  process.stderr.write(`check:no-lab: the lab leaked into dist:\n${hits.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write('check:no-lab: dist has no lab code\n');
