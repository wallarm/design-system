import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { createRsbuild, type RsbuildPlugin, rspack } from '@rsbuild/core';

const PEERS = [/^react(-dom)?(\/|$)/, /^@floating-ui\/dom$/];

/**
 * The production code Rsbuild makes of `page`, a module's source whose imports resolve from `cwd`.
 * Peers stay external as `require(…)` calls, so the code is for measuring and scanning; pass
 * `externals: []` for code that runs in a page.
 */
export async function bundle(
  cwd: string,
  page: string,
  options: { plugins?: RsbuildPlugin[]; externals?: RegExp[] } = {},
): Promise<string> {
  return (await bundleFiles(cwd, page, options)).map(({ code }) => code).join('\n');
}

/** `bundle`'s output file by file, in its order; a lazy chunk (a dynamic `import()`) is `lazy`. */
export async function bundleFiles(
  cwd: string,
  page: string,
  { plugins = [], externals = PEERS }: { plugins?: RsbuildPlugin[]; externals?: RegExp[] } = {},
): Promise<{ file: string; code: string; lazy: boolean }[]> {
  const out = mkdtempSync(path.join(tmpdir(), 'behaviors-bundle-'));
  const entry = path.join(cwd, '__bundle-page.js');
  try {
    const rsbuild = await createRsbuild({
      cwd,
      rsbuildConfig: {
        mode: 'production',
        logLevel: 'error',
        plugins,
        source: { entry: { page: entry } },
        output: { distPath: { root: out }, externals },
        splitChunks: false,
        performance: { printFileSize: false },
        tools: {
          rspack: {
            externalsType: 'commonjs',
            plugins: [new rspack.experiments.VirtualModulesPlugin({ [entry]: page })],
          },
        },
      },
    });
    const { close } = await rsbuild.build();
    await close();
    return readdirSync(out, { recursive: true, encoding: 'utf8' })
      .filter(file => file.endsWith('.js'))
      .sort()
      .map(file => ({
        file,
        code: readFileSync(path.join(out, file), 'utf8'),
        lazy: file.split(/[\\/]/).includes('async'),
      }));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

/** A page that uses every runtime export of `specifiers`, so the bundle keeps them all. */
export const namespacePage = (specifiers: string[]): string =>
  `${specifiers.map((from, i) => `import * as m${i} from ${JSON.stringify(from)};`).join('\n')}\n` +
  `globalThis.all = [${specifiers.map((_, i) => `m${i}`).join(', ')}];\n`;
