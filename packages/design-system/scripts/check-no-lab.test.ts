import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// @rstest-environment node
import { afterEach, describe, expect, it } from '@rstest/core';

import { noLabProblems } from './noLabProblems';

const dirs: string[] = [];
function dist(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'no-lab-'));
  dirs.push(dir);
  for (const [rel, code] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), code);
  }
  return dir;
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('noLabProblems', () => {
  it('passes a clean dist', () => {
    expect(
      noLabProblems(dist({ 'index.js': "import { x } from './components/Button';" }), {}),
    ).toEqual([]);
  });

  it('reports dist/lab', () => {
    expect(noLabProblems(dist({ 'lab/index.js': 'export {};' }), {})).toEqual(['dist/lab exists']);
  });

  it('reports a file that imports lab code', () => {
    const dir = dist({
      'components/Rating/Rating.js': "import { Stars } from '../../lab/Rating';",
    });
    expect(noLabProblems(dir, {})).toEqual(['dist/components/Rating/Rating.js imports lab code']);
  });

  it('reports a behaviors import while behaviors is not in dependencies', () => {
    const dir = dist({
      'components/Rating/Rating.d.ts': "import type { Part } from '@wallarm-org/behaviors';",
    });
    expect(noLabProblems(dir, { dependencies: { react: '19.0.0' } })).toEqual([
      'dist/components/Rating/Rating.d.ts imports @wallarm-org/behaviors, which is not in dependencies (publish it first, see packages/behaviors/README.md)',
    ]);
  });

  it('passes a behaviors import once behaviors is in dependencies', () => {
    const dir = dist({
      'components/Rating/Rating.js': "import { rating } from '@wallarm-org/behaviors';",
    });
    expect(noLabProblems(dir, { dependencies: { '@wallarm-org/behaviors': '^1.0.0' } })).toEqual(
      [],
    );
  });
});
