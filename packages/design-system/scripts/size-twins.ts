/**
 * X-10: the gzipped production size of each lab twin next to its DS component, React and
 * Floating UI left out. Only a report (R355): it exits 0 whatever the sizes. `DS` and `Lab` bundle
 * the whole folder (lazy chunks included); `basic` imports the twin's root and main parts (`Select`,
 * `SelectButton`, `SelectPositioner`, `SelectContent`, `SelectOption`), and `lazy` is what dynamic
 * imports load later, in its own chunks.
 *
 * Usage: pnpm --filter @wallarm-org/behaviors build && pnpm size:twins
 */

import { pluginReact } from '@rsbuild/plugin-react';
import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { bundleFiles, namespacePage } from '../../behaviors/scripts/bundle';
import { dsFolder, labTwins } from './dsFolder';

const ROOT = path.resolve(import.meta.dirname, '..');

const gz = (code: string) => gzipSync(code).length;
const build = (page: string) =>
  bundleFiles(ROOT, page, { plugins: [pluginReact({ reactCompiler: true })] });

const size = async (folder: string) => {
  const files = await build(namespacePage([`./src/${folder}/index.ts`]));
  const lazy = files.filter(file => file.lazy);
  return {
    all: gz(files.map(({ code }) => code).join('\n')),
    lazy: lazy.length ? gz(lazy.map(({ code }) => code).join('\n')) : 0,
    chunks: lazy.length,
  };
};
// The parts most uses of a twin import: the root named like its last segment and its main parts.
const PARTS = ['Trigger', 'Button', 'Positioner', 'Content', 'Item', 'Option'];
// Twins whose root is not named like the folder. `–` stays for a twin with no component
// (AgentLookBuilder is data only).
const BASIC: Record<string, string[]> = {
  InputOTP: ['OTPInput'],
  Radio: ['RadioGroup', 'RadioGroupItem'],
  Resizable: ['ResizablePanelGroup', 'ResizablePanel', 'ResizableHandle'],
  'Table/EditableCell': ['EditableTextCell'],
  Toast: ['Toaster', 'toaster'],
};
const basic = async (folder: string, twin: string) => {
  const name = path.basename(twin);
  const index = readFileSync(path.join(ROOT, 'src', folder, 'index.ts'), 'utf8');
  const names = (BASIC[twin] ?? [name, ...PARTS.map(part => `${name}${part}`)]).filter(n =>
    new RegExp(`(?<!type )\\b${n}\\b(?=\\s*[,}])`).test(index),
  );
  if (!names.length) return undefined;
  const list = names.join(', ');
  const files = await build(
    `import { ${list} } from './src/${folder}';\nglobalThis.all = [${list}];\n`,
  );
  return gz(files.map(({ code }) => code).join('\n'));
};
const kB = (bytes: number | undefined) =>
  bytes === undefined ? '–' : `${(bytes / 1000).toFixed(1)} kB`;
const lazyCell = ({ lazy, chunks }: { lazy: number; chunks: number }) =>
  chunks ? `${kB(lazy)} (${chunks})` : '–';

const rows = [
  '| Twin | DS | Lab | Change | DS basic | Lab basic | DS lazy | Lab lazy |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
];
for (const twin of labTwins()) {
  const folder = dsFolder(twin);
  if (!folder) continue;
  const ds = await size(`components/${folder}`);
  const lab = await size(`lab/components/${twin}`);
  const change = Math.round((lab.all / ds.all - 1) * 100);
  const dsBasic = await basic(`components/${folder}`, twin);
  const labBasic = await basic(`lab/components/${twin}`, twin);
  rows.push(
    `| ${twin} | ${kB(ds.all)} | ${kB(lab.all)} | ${change > 0 ? '+' : ''}${change} % | ` +
      `${kB(dsBasic)} | ${kB(labBasic)} | ${lazyCell(ds)} | ${lazyCell(lab)} |`,
  );
}

const table = `${rows.join('\n')}\n`;
process.stdout.write(table);
const summary = process.env.GITHUB_STEP_SUMMARY;
if (summary) appendFileSync(summary, `### Lab twins against DS\n\n${table}`);
