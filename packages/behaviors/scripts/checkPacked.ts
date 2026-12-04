/**
 * X-03: packs the package the way a publish would (prepare-publish → pnpm pack →
 * restore-package), checks the packed manifest and file list, then typechecks every
 * `exports` key from a scratch consumer under `bundler` and `node16` resolution with
 * `skipLibCheck: false`. Then bundles a page using every runtime export of `.`, `./react` and
 * `./agent` with Rsbuild in production and fails on development code in it (C2, R323).
 */

import { createRsbuild } from '@rsbuild/core';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { manifestProblems, type PackedManifest } from '../src/tests/packedManifest';

const ROOT = path.resolve(import.meta.dirname, '..');
const PEERS = ['react', 'react-dom', '@types/react', '@types/react-dom', '@floating-ui/dom'];

const fail = (message: string): never => {
  process.stderr.write(`check:packed: ${message}\n`);
  process.exit(1);
};

if (!existsSync(path.join(ROOT, 'dist/index.js'))) fail('dist/index.js missing — run build first');

const run = (cmd: string, args: string[], cwd = ROOT) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

const tmp = mkdtempSync(path.join(tmpdir(), 'behaviors-packed-'));
try {
  run('pnpm', ['exec', 'prepare-publish']);
  run('pnpm', ['pack', '--pack-destination', tmp]);
} finally {
  run('pnpm', ['exec', 'restore-package']);
}

const tarball = path.join(
  tmp,
  readdirSync(tmp).find(f => f.endsWith('.tgz')) ?? fail('no tarball packed'),
);
const app = path.join(tmp, 'app');
const pkgDir = path.join(app, 'node_modules/@wallarm-org/behaviors');
mkdirSync(pkgDir, { recursive: true });
run('tar', ['-xzf', tarball, '-C', pkgDir, '--strip-components=1']);

const files = run('tar', ['-tzf', tarball])
  .split('\n')
  .filter(Boolean)
  .map(f => f.replace(/^package\//, ''));
const pkg = JSON.parse(readFileSync(path.join(pkgDir, 'package.json'), 'utf8')) as PackedManifest;
const problems = manifestProblems(pkg, files);

for (const name of PEERS) {
  const link = path.join(app, 'node_modules', name);
  mkdirSync(path.dirname(link), { recursive: true });
  symlinkSync(path.join(ROOT, 'node_modules', name), link);
}

const keys = Object.keys(pkg.exports);
writeFileSync(path.join(app, 'package.json'), '{"type":"module"}\n');
writeFileSync(
  path.join(app, 'index.ts'),
  `${keys.map((key, i) => `import * as m${i} from '${pkg.name}${key.slice(1)}';`).join('\n')}\n` +
    `export const all = [${keys.map((_, i) => `m${i}`).join(', ')}];\n`,
);

const MODES = { bundler: ['esnext', 'bundler'], node16: ['node16', 'node16'] } as const;
const tscErrors: string[] = [];
for (const [mode, [module, moduleResolution]] of Object.entries(MODES)) {
  const config = `tsconfig.${mode}.json`;
  const compilerOptions = {
    strict: true,
    skipLibCheck: false,
    noEmit: true,
    jsx: 'react-jsx',
    lib: ['dom', 'esnext'],
    types: [],
    module,
    moduleResolution,
  };
  writeFileSync(path.join(app, config), JSON.stringify({ compilerOptions, files: ['index.ts'] }));
  try {
    run(path.join(ROOT, 'node_modules/.bin/tsc'), ['-p', config], app);
  } catch (error) {
    tscErrors.push(`tsc (${mode}):\n${(error as { stdout?: string }).stdout ?? String(error)}`);
  }
}

if (problems.length > 0 || tscErrors.length > 0) {
  fail([...problems, ...tscErrors].join('\n'));
}

// The leak check: a namespace import keeps every export, peers stay external, so the bundle is
// behaviors' own production code. `#dev` must resolve to the stub there.
const LEAKS = ['__WDS__', 'wds.devtools.history@1', 'console.warn'];
const ENTRIES = ['.', './react', './agent'];
writeFileSync(
  path.join(app, 'page.js'),
  `${ENTRIES.map((key, i) => `import * as m${i} from '${pkg.name}${key.slice(1)}';`).join('\n')}\n` +
    `globalThis.all = [${ENTRIES.map((_, i) => `m${i}`).join(', ')}];\n`,
);
const rsbuild = await createRsbuild({
  cwd: app,
  rsbuildConfig: {
    mode: 'production',
    source: { entry: { page: './page.js' } },
    output: {
      distPath: { root: 'bundle' },
      externals: [/^react(-dom)?(\/|$)/, '@floating-ui/dom'],
    },
    performance: { printFileSize: false },
    // Peers become `require(…)` calls, never read: the bundle is only scanned.
    tools: { rspack: { externalsType: 'commonjs' } },
  },
});
await rsbuild.build();
const bundle = path.join(app, 'bundle/static/js');
const code = readdirSync(bundle, { recursive: true })
  .filter(file => String(file).endsWith('.js'))
  .map(file => readFileSync(path.join(bundle, String(file)), 'utf8'))
  .join('\n');
const leaks = LEAKS.filter(leak => code.includes(leak));
if (leaks.length > 0) fail(`production bundle has development code: ${leaks.join(', ')}`);

rmSync(tmp, { recursive: true, force: true });
process.stdout.write(`check:packed: ${keys.length} exports keys clean (bundler, node16)\n`);
process.stdout.write('check:packed: no dev code in production bundles\n');
