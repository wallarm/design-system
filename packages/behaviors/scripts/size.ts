/**
 * X-10: the gzipped production size of every entry and of every part folder of `./react`, peers
 * left out, against `size-budget.json`. An entry over its budget fails (R355); `--update` writes
 * the measured sizes as the new budgets. Single-import probes (`react SwitchRoot`: that export
 * alone) get 2 % and must leave out what a shared file used to pin (`CLOSURE`).
 *
 * Usage: pnpm build && pnpm size [--update]
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

import { isRecord, prop } from '../src/kernel/narrow';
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

const manifest: unknown = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const exports = prop(manifest, 'exports');
if (!isRecord(exports)) fail('package.json has no exports');
// A string target is a plain file (the metadata JSON), not a bundle.
const jsOf = (target: unknown) => {
  const file = prop(target, 'default');
  return typeof file === 'string' && file.endsWith('.js') ? file : undefined;
};
const entries: [name: string, files: string[]][] = [
  ...Object.entries(isRecord(exports) ? exports : {}).flatMap(
    ([name, target]): [string, string[]][] => {
      const js = jsOf(target);
      return js ? [[name, [js]]] : [];
    },
  ),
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

// What one `./react` export alone must not bundle: a primitive its file's neighbours define.
const primitive = (name: string) => new RegExp(`\\bname:\\s*["']${name}["']`);
const inputGroup = /\bclearOnEscape\b/;
const CLOSURE: Record<string, RegExp[]> = {
  SeparatorRoot: [],
  ButtonRoot: [],
  SwitchRoot: [primitive('checkbox-group')],
  HoverCardRoot: [primitive('popover')],
  SelectRoot: [primitive('popover')],
  MenuRoot: [primitive('popover')],
  InputRoot: [inputGroup, primitive('textarea')],
  TextareaRoot: [inputGroup, primitive('input')],
  // ~5.2 kB over the createParts baseline (ButtonRoot 9.8 kB), measured 2026-12-22, gzip alone:
  // tooltip autoPosition 1.2, chartNav 1.1, agent 1.0, readout 0.9, announce 0.6, paintStyle 0.3
  // kB, the primitive the rest. Kept whole on purpose: each piece is a chart contract (keys,
  // readout, agent, tooltip), and a chart without a tooltip is rare.
  ChartRoot: [primitive('popover'), primitive('tooltip')],
};
const closure: string[] = [];
for (const [probe, forbidden] of Object.entries(CLOSURE)) {
  const page = `import { ${probe} } from './dist/react/index.js';\nglobalThis.all = ${probe};\n`;
  const code = await bundle(ROOT, page);
  rows.push({ name: `react ${probe}`, size: gzipSync(code).length, tolerance: 0.02 });
  for (const re of forbidden) if (re.test(code)) closure.push(`react ${probe}: bundles ${re}`);
}

const saved: unknown = existsSync(BUDGET) ? JSON.parse(readFileSync(BUDGET, 'utf8')) : {};
const budgets = Object.fromEntries(
  Object.entries(isRecord(saved) ? saved : {}).filter(
    (budget): budget is [string, number] => typeof budget[1] === 'number',
  ),
);
process.stdout.write('| Entry | Size, B | Budget, B |\n| --- | ---: | ---: |\n');
for (const { name, size } of rows) {
  process.stdout.write(`| ${name} | ${size} | ${budgets[name] ?? '–'} |\n`);
}

const update = process.argv.includes('--update');
if (update) {
  const next = Object.fromEntries(rows.map(({ name, size }) => [name, size]));
  writeFileSync(BUDGET, `${JSON.stringify(next, null, 2)}\n`);
  process.stdout.write('size: budgets written to size-budget.json\n');
}
const problems = [...(update ? [] : sizeProblems(rows, budgets)), ...closure];
if (problems.length > 0) fail(`\n${problems.join('\n')}`);
