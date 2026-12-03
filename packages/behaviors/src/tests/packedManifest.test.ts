import { describe, expect, it } from '@rstest/core';
import { manifestProblems, type PackedManifest } from './packedManifest';

const entry = (dir: string) => ({
  types: `./dist${dir}/index.d.ts`,
  default: `./dist${dir}/index.js`,
});

const manifest = (): PackedManifest => ({
  name: '@wallarm-org/behaviors',
  license: 'MIT AND Apache-2.0',
  exports: { '.': entry(''), './react': entry('/react'), './testing': entry('/testing') },
  files: ['dist', 'docs', 'skills', 'LICENSE', 'THIRD_PARTY_NOTICES.md'],
});

const FILES = [
  'package.json',
  'LICENSE',
  'THIRD_PARTY_NOTICES.md',
  'README.md',
  ...['', '/react', '/testing'].flatMap(dir => [`dist${dir}/index.d.ts`, `dist${dir}/index.js`]),
];

describe('manifestProblems', () => {
  it('accepts a clean packed manifest', () => {
    expect(manifestProblems(manifest(), FILES)).toEqual([]);
  });

  it('flags a development condition and a src target', () => {
    const pkg = manifest();
    (pkg.exports['.'] as Record<string, string>).development = './src/index.ts';
    expect(manifestProblems(pkg, FILES)).toEqual([
      '. development: condition must not ship',
      '. development: ./src/index.ts is outside dist',
    ]);
  });

  it('flags a target missing from the tarball', () => {
    const files = FILES.filter(f => f !== 'dist/react/index.d.ts');
    expect(manifestProblems(manifest(), files)).toEqual([
      './react types: ./dist/react/index.d.ts missing',
    ]);
  });

  it('flags a missing legal file and a wrong license', () => {
    const pkg = { ...manifest(), license: 'MIT' };
    expect(
      manifestProblems(
        pkg,
        FILES.filter(f => f !== 'LICENSE'),
      ),
    ).toEqual(['missing file: LICENSE', 'license: expected "MIT AND Apache-2.0", got "MIT"']);
  });

  it('flags shipped tests or sources', () => {
    expect(manifestProblems(manifest(), [...FILES, 'dist/x.test.js', 'src/a.ts'])).toEqual([
      'shipped: dist/x.test.js',
      'shipped: src/a.ts',
    ]);
  });
});
