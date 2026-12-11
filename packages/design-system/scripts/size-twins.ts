/**
 * X-10: the gzipped production size of each lab twin next to its DS component, React and
 * Floating UI left out. Only a report (R355): it exits 0 whatever the sizes. `DS` and `Lab` bundle
 * the whole folder (lazy chunks included); `basic` imports only the export named like the twin
 * (`Select`), and `lazy` is what dynamic imports load later, in its own chunks.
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
// The export named like the twin's last segment, when its index has one.
const basic = async (folder: string) => {
  const name = path.basename(folder);
  const index = readFileSync(path.join(ROOT, 'src', folder, 'index.ts'), 'utf8');
  if (!new RegExp(`(?<!type )\\b${name}\\b(?=\\s*[,}])`).test(index)) return undefined;
  const files = await build(
    `import { ${name} } from './src/${folder}';\nglobalThis.all = ${name};\n`,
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
  const dsBasic = await basic(`components/${folder}`);
  const labBasic = await basic(`lab/components/${twin}`);
  rows.push(
    `| ${twin} | ${kB(ds.all)} | ${kB(lab.all)} | ${change > 0 ? '+' : ''}${change} % | ` +
      `${kB(dsBasic)} | ${kB(labBasic)} | ${lazyCell(ds)} | ${lazyCell(lab)} |`,
  );
}

const table = `${rows.join('\n')}\n`;
process.stdout.write(table);
const summary = process.env.GITHUB_STEP_SUMMARY;
if (summary) appendFileSync(summary, `### Lab twins against DS\n\n${table}`);
