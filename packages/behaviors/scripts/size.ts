/**
 * X-10: the gzipped production size of every entry and of every part folder of `./react`, peers
 * left out, against `size-budget.json`. An entry over its budget fails (R355); `--update` writes
 * the measured sizes as the new budgets.
 *
 * Usage: pnpm build && pnpm size [--update]
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { type SizeRow, sizeProblems } from '../src/tests/sizeBudget';
import { bundle, namespacePage } from './bundle';

const ROOT = path.resolve(import.meta.dirname, '..');
const BUDGET = path.join(ROOT, 'size-budget.json');
const PARTS = 'react/parts';

const fail = (message: string): never => {
  process.stderr.write(`size: ${message}\n`);
  process.exit(1);
};

if (!existsSync(path.join(ROOT, 'dist/index.js'))) fail('dist/index.js missing — run build first');

const { exports } = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
  exports: Record<string, string | { default?: string }>;
};
// A string target is a plain file (the metadata JSON), not a bundle.
const jsOf = (target: string | { default?: string }) =>
  typeof target === 'object' && target.default?.endsWith('.js') ? target.default : undefined;
const entries: [name: string, files: string[]][] = [
  ...Object.entries(exports)
    .filter(([, target]) => jsOf(target))
    .map(([name, target]): [string, string[]] => [name, [jsOf(target) as string]]),
  ...readdirSync(path.join(ROOT, 'src', PARTS))
    .sort()
    .map((folder): [string, string[]] => [
      `react/${folder}`,
      readdirSync(path.join(ROOT, 'dist', PARTS, folder))
        .filter(file => file.endsWith('.js'))
        .sort()
        .map(file => `./dist/${PARTS}/${folder}/${file}`),
    ]),
];

const rows: SizeRow[] = [];
for (const [name, files] of entries) {
  rows.push({ name, size: gzipSync(await bundle(ROOT, namespacePage(files))).length });
}

const budgets = existsSync(BUDGET)
  ? (JSON.parse(readFileSync(BUDGET, 'utf8')) as Record<string, number>)
  : {};
process.stdout.write('| Entry | Size, B | Budget, B |\n| --- | ---: | ---: |\n');
for (const { name, size } of rows) {
  process.stdout.write(`| ${name} | ${size} | ${budgets[name] ?? '–'} |\n`);
}

if (process.argv.includes('--update')) {
  const next = Object.fromEntries(rows.map(({ name, size }) => [name, size]));
  writeFileSync(BUDGET, `${JSON.stringify(next, null, 2)}\n`);
  process.stdout.write('size: budgets written to size-budget.json\n');
} else {
  const problems = sizeProblems(rows, budgets);
  if (problems.length > 0) fail(`\n${problems.join('\n')}`);
}
