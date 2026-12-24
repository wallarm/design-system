/**
 * Fails when the Behaviors Lab reaches the published build: `dist/lab` exists, a built file
 * imports lab code, or a built file imports `@wallarm-org/behaviors` while it is still a
 * devDependency (it moves to `dependencies` once published).
 *
 * Usage: pnpm build && pnpm check:no-lab
 */

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { noLabProblems } from './noLabProblems';

const DIST = path.resolve(import.meta.dirname, '../dist');

if (!existsSync(DIST)) {
  process.stderr.write('check:no-lab: no dist found — run build first\n');
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../package.json'), 'utf8'));
const hits = noLabProblems(DIST, pkg);

if (hits.length > 0) {
  process.stderr.write(`check:no-lab: the lab leaked into dist:\n${hits.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write('check:no-lab: dist has no lab code\n');
