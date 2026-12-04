/**
 * X-10: the gzipped production size of each lab twin next to its DS component, React and
 * Floating UI left out. Only a report (R355): it exits 0 whatever the sizes.
 *
 * Usage: pnpm --filter @wallarm-org/behaviors build && pnpm size:twins
 */

import { pluginReact } from '@rsbuild/plugin-react';
import { appendFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { bundle, namespacePage } from '../../behaviors/scripts/bundle';
import { dsFolder } from './dsFolder';

const ROOT = path.resolve(import.meta.dirname, '..');

const size = async (folder: string) => {
  const plugins = [pluginReact({ reactCompiler: true })];
  const code = await bundle(ROOT, namespacePage([`./src/${folder}/index.ts`]), { plugins });
  return gzipSync(code).length;
};
const kB = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`;

const rows = ['| Twin | DS | Lab | Change |', '| --- | ---: | ---: | ---: |'];
for (const twin of readdirSync(path.join(ROOT, 'src/lab')).sort()) {
  const folder = dsFolder(twin);
  if (!folder || !existsSync(path.join(ROOT, 'src/lab', twin, 'index.ts'))) continue;
  const ds = await size(`components/${folder}`);
  const lab = await size(`lab/${twin}`);
  const change = Math.round((lab / ds - 1) * 100);
  rows.push(`| ${twin} | ${kB(ds)} | ${kB(lab)} | ${change > 0 ? '+' : ''}${change} % |`);
}

const table = `${rows.join('\n')}\n`;
process.stdout.write(table);
const summary = process.env.GITHUB_STEP_SUMMARY;
if (summary) appendFileSync(summary, `### Lab twins against DS\n\n${table}`);
