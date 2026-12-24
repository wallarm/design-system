import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { globSync } from 'glob';

const BEHAVIORS = '@wallarm-org/behaviors';
// A relative specifier that walks into a `lab` folder: './lab', '../../lab/Rating'.
const LAB_IMPORT = /['"]\.{1,2}\/(?:[^'"\n]*\/)?lab(?:\/[^'"\n]*)?['"]/;

/**
 * What keeps the lab out of the published build: no `dist/lab`, no import of lab code,
 * and an import of `@wallarm-org/behaviors` only once it is in `dependencies` (published).
 */
export function noLabProblems(
  dist: string,
  pkg: { dependencies?: Record<string, string> },
): string[] {
  const behaviorsIsDependency = Boolean(pkg.dependencies?.[BEHAVIORS]);
  const problems = existsSync(path.join(dist, 'lab')) ? ['dist/lab exists'] : [];
  for (const rel of globSync('**/*.{js,d.ts}', { cwd: dist, ignore: 'lab/**' }).sort()) {
    const code = readFileSync(path.join(dist, rel), 'utf8');
    if (LAB_IMPORT.test(code)) problems.push(`dist/${rel} imports lab code`);
    if (!behaviorsIsDependency && code.includes(BEHAVIORS)) {
      problems.push(
        `dist/${rel} imports ${BEHAVIORS}, which is not in dependencies (publish it first, see packages/behaviors/README.md)`,
      );
    }
  }
  return problems;
}
