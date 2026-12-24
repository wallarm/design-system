/**
 * §8 phase exit: `scratch-consumer <dir>` builds and packs behaviors and DS the way a publish
 * would, then creates `<dir>`, an empty strict app with both tarballs unpacked into its
 * `node_modules` and the peers and test tools linked from this repo. An agent then builds a
 * component in it from `node_modules/@wallarm-org/behaviors/skills/wallarm-ui/SKILL.md` alone.
 * No `src/styles.css`: writing it is part of what the skill must teach.
 */

import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { PEERS, pack, run } from './pack';

const ROOT = path.resolve(import.meta.dirname, '..');
const DS = path.resolve(ROOT, '../design-system');
const target = process.argv[2];
if (!target) throw new Error('usage: scratch-consumer <dir>');
const app = path.resolve(target);
if (existsSync(app)) throw new Error(`${app} exists — pass a new directory`);

run('pnpm', ['--filter', '@wallarm-org/behaviors', 'build'], ROOT);
run('pnpm', ['--filter', '@wallarm-org/design-system', 'build'], ROOT);

const tmp = mkdtempSync(path.join(tmpdir(), 'scratch-consumer-'));
const tarballs = {
  '@wallarm-org/behaviors': pack(ROOT, tmp),
  '@wallarm-org/design-system': pack(DS, tmp),
};

mkdirSync(path.join(app, 'src'), { recursive: true });
const dependencies: Record<string, string> = {};
for (const [name, tarball] of Object.entries(tarballs)) {
  const copy = path.join(app, path.basename(tarball));
  run('cp', [tarball, copy], app);
  dependencies[name] = `file:./${path.basename(tarball)}`;
  const dir = path.join(app, 'node_modules', name);
  mkdirSync(dir, { recursive: true });
  run('tar', ['-xzf', copy, '-C', dir, '--strip-components=1'], app);
}
rmSync(tmp, { recursive: true, force: true });

const LINKS: Record<string, string[]> = {
  [ROOT]: [
    ...PEERS,
    '@rstest/core',
    '@testing-library/react',
    '@testing-library/user-event',
    'jsdom',
  ],
  [DS]: ['class-variance-authority', 'clsx', 'tailwind-merge', 'tailwindcss', 'tw-animate-css'],
};
for (const [from, names] of Object.entries(LINKS)) {
  for (const name of names) {
    const link = path.join(app, 'node_modules', name);
    mkdirSync(path.dirname(link), { recursive: true });
    symlinkSync(path.join(from, 'node_modules', name), link);
  }
}

const json = (file: string, value: unknown) =>
  writeFileSync(path.join(app, file), `${JSON.stringify(value, null, 2)}\n`);
json('package.json', { name: 'scratch-consumer', private: true, type: 'module', dependencies });
json('tsconfig.json', {
  compilerOptions: {
    target: 'es2022',
    module: 'esnext',
    moduleResolution: 'bundler',
    jsx: 'react-jsx',
    lib: ['dom', 'dom.iterable', 'esnext'],
    strict: true,
    exactOptionalPropertyTypes: true,
    noUncheckedIndexedAccess: true,
    skipLibCheck: false,
    noEmit: true,
    types: [],
  },
  // The config keeps `tsc` from failing TS18003 while `src/` is still empty.
  include: ['src', 'rstest.config.ts'],
});
writeFileSync(
  path.join(app, 'rstest.config.ts'),
  `import { defineConfig } from '@rstest/core';

export default defineConfig({
  testEnvironment: 'jsdom',
  tools: { swc: { jsc: { transform: { react: { runtime: 'automatic' } } } } },
});
`,
);
process.stdout.write(`scratch-consumer: ${app} ready\n`);
