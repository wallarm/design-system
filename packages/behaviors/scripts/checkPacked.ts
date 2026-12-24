/**
 * X-03: packs the package the way a publish would (prepare-publish → pnpm pack →
 * restore-package), checks the packed manifest and file list, then typechecks every
 * `exports` key from a scratch consumer under `bundler` and `node16` resolution with
 * `strict`, `exactOptionalPropertyTypes` and `skipLibCheck: false`, emits declarations for a
 * consumer that defines its own primitive (`fixtures/consumer-primitive.ts`, no TS2742), and
 * imports every entry in Node, as an app's server does (C4). Then bundles a page using every runtime export of `.`, `./react` and
 * `./agent` with Rsbuild in production and fails on development code in it (C2, R323).
 */

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { isRecord, prop } from '../src/kernel/narrow';
import { manifestProblems, type PackedManifest } from '../src/tests/packedManifest';
import { bundle, namespacePage } from './bundle';
import { PEERS, pack, run as runIn } from './pack';

const ROOT = path.resolve(import.meta.dirname, '..');

const fail = (message: string): never => {
  process.stderr.write(`check:packed: ${message}\n`);
  process.exit(1);
};

if (!existsSync(path.join(ROOT, 'dist/index.js'))) fail('dist/index.js missing — run build first');

const run = (cmd: string, args: string[], cwd = ROOT) => runIn(cmd, args, cwd);

const tmp = mkdtempSync(path.join(tmpdir(), 'behaviors-packed-'));
const tarball = pack(ROOT, tmp);
const app = path.join(tmp, 'app');
const pkgDir = path.join(app, 'node_modules/@wallarm-org/behaviors');
mkdirSync(pkgDir, { recursive: true });
run('tar', ['-xzf', tarball, '-C', pkgDir, '--strip-components=1']);

const files = run('tar', ['-tzf', tarball])
  .split('\n')
  .filter(Boolean)
  .map(f => f.replace(/^package\//, ''));
// The packed `package.json`, read field by field: one of the wrong type fails here, by name.
const isStrings = (value: unknown): value is Record<string, string> =>
  isRecord(value) && Object.values(value).every(item => typeof item === 'string');
function readManifest(file: string): PackedManifest {
  const raw: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!isRecord(raw)) return fail('package.json is not an object');
  const { name, license, files, dependencies, peerDependencies } = raw;
  if (typeof name !== 'string') return fail('package.json has no name');
  if (!isRecord(raw.exports)) return fail('package.json has no exports');
  const exports: PackedManifest['exports'] = {};
  for (const [key, target] of Object.entries(raw.exports)) {
    if (typeof target !== 'string' && !isStrings(target)) {
      return fail(`exports ${key} is neither a path nor conditions of paths`);
    }
    exports[key] = target;
  }
  if (license !== undefined && typeof license !== 'string') return fail('license is not text');
  const list: unknown[] | undefined = Array.isArray(files) ? files : undefined;
  const paths = list?.filter((file): file is string => typeof file === 'string');
  if (files !== undefined && (!list || paths?.length !== list.length)) {
    return fail('files is not a list of paths');
  }
  if (dependencies !== undefined && !isStrings(dependencies)) {
    return fail('dependencies are not names and versions');
  }
  if (peerDependencies !== undefined && !isStrings(peerDependencies)) {
    return fail('peerDependencies are not names and versions');
  }
  return {
    name,
    exports,
    ...(license !== undefined && { license }),
    ...(paths && { files: paths }),
    ...(dependencies !== undefined && { dependencies }),
    ...(peerDependencies !== undefined && { peerDependencies }),
  };
}
const pkg = readManifest(path.join(pkgDir, 'package.json'));
const problems = manifestProblems(pkg, files);

for (const name of PEERS) {
  const link = path.join(app, 'node_modules', name);
  mkdirSync(path.dirname(link), { recursive: true });
  symlinkSync(path.join(ROOT, 'node_modules', name), link);
}

// `layer.css` and the metadata JSON have no declarations to check: the manifest checks them.
const keys = Object.keys(pkg.exports).filter(key => !/\.(css|json)$/.test(key));
writeFileSync(path.join(app, 'package.json'), '{"type":"module"}\n');
writeFileSync(
  path.join(app, 'index.ts'),
  `${keys.map((key, i) => `import * as m${i} from '${pkg.name}${key.slice(1)}';`).join('\n')}\n` +
    `export const all = [${keys.map((_, i) => `m${i}`).join(', ')}];\n`,
);

writeFileSync(
  path.join(app, 'consumer-primitive.ts'),
  readFileSync(path.join(ROOT, 'scripts/fixtures/consumer-primitive.ts')),
);

const STRICT = {
  strict: true,
  exactOptionalPropertyTypes: true,
  skipLibCheck: false,
  jsx: 'react-jsx',
  lib: ['dom', 'esnext'],
  types: [],
};
const RUNS = {
  bundler: {
    files: ['index.ts'],
    options: { module: 'esnext', moduleResolution: 'bundler', noEmit: true },
  },
  node16: {
    files: ['index.ts'],
    options: { module: 'node16', moduleResolution: 'node16', noEmit: true },
  },
  declaration: {
    files: ['consumer-primitive.ts'],
    options: {
      module: 'node16',
      moduleResolution: 'node16',
      declaration: true,
      emitDeclarationOnly: true,
      outDir: 'declarations',
    },
  },
};
const tscErrors: string[] = [];
for (const [mode, { files: runFiles, options }] of Object.entries(RUNS)) {
  const config = `tsconfig.${mode}.json`;
  const compilerOptions = { ...STRICT, ...options };
  writeFileSync(path.join(app, config), JSON.stringify({ compilerOptions, files: runFiles }));
  try {
    run(path.join(ROOT, 'node_modules/.bin/tsc'), ['-p', config], app);
  } catch (error) {
    tscErrors.push(`tsc (${mode}):\n${String(prop(error, 'stdout') ?? error)}`);
  }
}

// Node takes neither a folder nor a path without its extension, and has no DOM at import.
const importErrors: string[] = [];
for (const key of keys) {
  const specifier = `${pkg.name}${key.slice(1)}`;
  try {
    run('node', ['--input-type=module', '-e', `await import(${JSON.stringify(specifier)})`], app);
  } catch (error) {
    importErrors.push(
      `node import ${specifier}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

if (problems.length > 0 || tscErrors.length > 0 || importErrors.length > 0) {
  fail([...problems, ...tscErrors, ...importErrors].join('\n'));
}

// The leak check: a namespace import keeps every export, peers stay external, so the bundle is
// behaviors' own production code. `#dev` must resolve to the stub there.
const LEAKS = ['__WDS__', 'wds.devtools.history@1', 'console.warn'];
const ENTRIES = ['.', './react', './agent'];
const code = await bundle(app, namespacePage(ENTRIES.map(key => `${pkg.name}${key.slice(1)}`)));
const leaks = LEAKS.filter(leak => code.includes(leak));
if (leaks.length > 0) fail(`production bundle has development code: ${leaks.join(', ')}`);

rmSync(tmp, { recursive: true, force: true });
process.stdout.write(
  `check:packed: ${keys.length} exports keys clean (bundler, node16, declaration); layer.css shipped\n`,
);
process.stdout.write('check:packed: no dev code in production bundles\n');
