import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Writable } from 'node:stream';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { analyzeCommits } from '@semantic-release/commit-analyzer';
import semanticRelease from 'semantic-release';

import { defineConfig } from './releaserc.mjs';
import { prepare } from './stamp-migrations.mjs';

const logger = { log() {}, warn() {} };
const config = () =>
  defineConfig({
    tagFormat: 'v${version}',
    pkgRoot: 'packages/design-system',
    changelogFile: 'CHANGELOG.md',
    gitAssets: ['package.json'],
    releaseMessage: 'chore(release): ${nextRelease.version}',
    extraPrepare: ['./packages/configs/publishing/stamp-migrations.mjs'],
  });
const analyzerOptions = config().plugins.find(
  ([name]) => name === '@semantic-release/commit-analyzer',
)[1];

for (const [message, expected] of [
  ['feat(button): add a size', 'minor'],
  ['fix(select): close on blur', 'patch'],
  ['perf(table): reduce allocations', 'patch'],
  ['build(deps): update tooling', null],
  ['fix(button)!: remove old size', 'major'],
  ['refactor(button): replace sizes\n\nBREAKING CHANGE: remove old size', 'major'],
  ['revert: restore previous behavior', 'patch'],
]) {
  test(`release rules: ${message.split('\n')[0]}`, async () => {
    assert.equal(
      await analyzeCommits(analyzerOptions, {
        cwd: process.cwd(),
        logger,
        commits: [{ hash: 'a'.repeat(40), message }],
      }),
      expected,
    );
  });
}

test('a reverted feature does not trigger a release', async () => {
  const hash = 'a'.repeat(40);
  assert.equal(
    await analyzeCommits(analyzerOptions, {
      cwd: process.cwd(),
      logger,
      // semantic-release supplies git log order: newest commit first.
      commits: [
        {
          hash: 'b'.repeat(40),
          message: `revert: feat(button): add a size\n\nThis reverts commit ${hash}.`,
        },
        { hash, message: 'feat(button): add a size' },
      ],
    }),
    null,
  );
});

test('stable prepares migrations before git; RC never changes release files', () => {
  const previous = process.env.GITHUB_REF_NAME;
  try {
    process.env.GITHUB_REF_NAME = 'main';
    const stable = config();
    assert.deepEqual(
      stable.plugins.map(plugin => (typeof plugin === 'string' ? plugin : plugin[0])),
      [
        '@semantic-release/commit-analyzer',
        '@semantic-release/release-notes-generator',
        '@semantic-release/changelog',
        '@semantic-release/npm',
        './packages/configs/publishing/stamp-migrations.mjs',
        '@semantic-release/git',
        '@semantic-release/github',
      ],
    );
    process.env.GITHUB_REF_NAME = 'feat/deps';
    const rc = config();
    assert.deepEqual(
      rc.plugins.map(plugin => (typeof plugin === 'string' ? plugin : plugin[0])),
      [
        '@semantic-release/commit-analyzer',
        '@semantic-release/release-notes-generator',
        '@semantic-release/npm',
        '@semantic-release/github',
      ],
    );
    assert.equal(rc.plugins.at(-1)[1].releasedLabels, false);
    assert.equal(
      rc.plugins.find(([name]) => name === '@semantic-release/npm')[1].pkgRoot,
      'packages/design-system',
    );
  } finally {
    if (previous === undefined) delete process.env.GITHUB_REF_NAME;
    else process.env.GITHUB_REF_NAME = previous;
  }
});

test('migration prepare stamps only new IDs on major and leaves patch files untouched', async t => {
  const cwd = await mkdtemp(path.join(tmpdir(), 'wds-prepare-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const pkg = path.join(cwd, 'packages/migrator');
  await mkdir(path.join(pkg, 'src/migrations'), { recursive: true });
  for (const name of ['index', 'old', 'new']) {
    await writeFile(path.join(pkg, `src/migrations/${name}.ts`), '');
  }
  const file = path.join(pkg, 'versions.json');
  const original = JSON.stringify({ latest: '1.0.0', migrations: { old: '1.0.0' } });
  await writeFile(file, original);
  await prepare({}, { cwd, logger, nextRelease: { type: 'patch', version: '1.0.1' } });
  assert.equal(await readFile(file, 'utf8'), original);
  await prepare({}, { cwd, logger, nextRelease: { type: 'major', version: '2.0.0' } });
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), {
    latest: '2.0.0',
    migrations: { old: '1.0.0', new: '2.0.0' },
  });
});

test('publish lifecycle cleans exports and workspace dependencies, then restores the manifest', async t => {
  const cwd = await mkdtemp(path.join(tmpdir(), 'wds-publish-hooks-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  await writeFile(path.join(cwd, 'pnpm-workspace.yaml'), 'packages: [packages/*]\n');
  const pkg = path.join(cwd, 'packages/example');
  const dependency = path.join(cwd, 'packages/dependency');
  await mkdir(pkg, { recursive: true });
  await mkdir(dependency);
  await writeFile(
    path.join(dependency, 'package.json'),
    JSON.stringify({
      name: '@wallarm-org/dependency',
      version: '2.3.4',
    }),
  );
  const file = path.join(pkg, 'package.json');
  const original = JSON.stringify({
    name: '@wallarm-org/example',
    version: '1.2.0',
    files: ['src', 'dist'],
    exports: {
      '.': {
        development: './src/index.ts',
        types: './dist/index.d.ts',
        import: './dist/index.js',
        require: './dist/index.js',
      },
    },
    dependencies: { '@wallarm-org/dependency': 'workspace:*', react: '^19.0.0' },
  });
  await writeFile(file, original);
  const run = script =>
    execFileSync(
      process.execPath,
      ['--import', import.meta.resolve('tsx'), fileURLToPath(new URL(script, import.meta.url))],
      { cwd: pkg, env: { PATH: process.env.PATH }, stdio: 'pipe' },
    );
  run('./prepare-publish.ts');
  const prepared = JSON.parse(await readFile(file, 'utf8'));
  assert.deepEqual(prepared.exports['.'], {
    types: './dist/index.d.ts',
    import: './dist/index.js',
    require: './dist/index.js',
  });
  assert.deepEqual(prepared.files, ['dist']);
  assert.deepEqual(prepared.dependencies, { '@wallarm-org/dependency': '2.3.4', react: '^19.0.0' });
  assert.equal(prepared.version, '1.2.0');
  run('./restore-package.ts');
  assert.equal(await readFile(file, 'utf8'), original);
  await assert.rejects(readFile(`${file}.backup`), { code: 'ENOENT' });
});

test('semantic-release dry-run computes stable and RC versions without publishing', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'wds-release-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const remote = path.join(root, 'remote.git');
  const cwd = path.join(root, 'work');
  const env = { PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' };
  const git = (...args) =>
    execFileSync('git', args, {
      cwd,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  await mkdir(cwd);
  git('init', '--bare', '--initial-branch=main', remote);
  git('init', '--initial-branch=main');
  git('config', 'user.name', 'Release contract test');
  git('config', 'user.email', 'release-test@example.invalid');
  git('remote', 'add', 'origin', remote);
  git('commit', '--allow-empty', '-m', 'chore: initial');
  git('tag', 'v1.0.0');
  git('push', '-u', 'origin', 'main', '--tags');
  git('commit', '--allow-empty', '-m', 'feat(button): add size');
  git('push', 'origin', 'main');
  const run = async () => {
    const refs = git('ls-remote', 'origin');
    const result = await semanticRelease(
      {
        ...config(),
        repositoryUrl: pathToFileURL(remote).href,
        ci: false,
        dryRun: true,
        // Only analysis plugins: no network credentials or publish/prepare hooks.
        plugins: config()
          .plugins.slice(0, 2)
          .map(([name, options]) => [fileURLToPath(import.meta.resolve(name)), options]),
      },
      {
        cwd,
        env,
        stdout: new Writable({
          write(_chunk, _encoding, done) {
            done();
          },
        }),
        stderr: new Writable({
          write(_chunk, _encoding, done) {
            done();
          },
        }),
      },
    );
    assert.equal(git('ls-remote', 'origin'), refs);
    assert.equal(git('tag'), 'v1.0.0');
    assert.equal(git('status', '--porcelain'), '');
    return result;
  };
  const stable = await run();
  assert.equal(stable.nextRelease.version, '1.1.0');
  assert.equal(stable.nextRelease.channel, null);
  assert.match(stable.nextRelease.notes, /add size/);
  git('checkout', '-b', 'feat/deps');
  git('push', '-u', 'origin', 'feat/deps');
  const rc = await run();
  assert.equal(rc.nextRelease.version, '1.1.0-rc-feat-deps.1');
  assert.equal(rc.nextRelease.channel, 'feat/deps');
  git('checkout', '-b', 'maintenance/deps');
  git('push', '-u', 'origin', 'maintenance/deps');
  assert.equal(await run(), false);
});
