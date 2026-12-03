// Gates on source conventions that a type or a lint rule can't see.
import { describe, expect, it } from '@rstest/core';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';

const BEHAVIORS_SRC = __dirname;
const LAB = resolve(__dirname, '../../design-system/src/lab');

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });

/**
 * `path:line` for each non-test `.ts`/`.tsx` line under `roots` that matches `pattern`.
 * Exempt entries and returned paths are relative to the root that holds the file.
 */
function scanSources(roots: string[], pattern: RegExp, exempt: string[]): string[] {
  const found: string[] = [];
  for (const root of roots) {
    for (const file of sources(root)) {
      const rel = relative(root, file).split(sep).join('/');
      if (exempt.includes(rel)) continue;
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (pattern.test(line)) found.push(`${rel}:${index + 1}`);
        });
    }
  }
  return found;
}

/** A composition check outside `isComposing` misses Safari's final IME keydown (L1-16). */
const BARE_COMPOSING = /\.isComposing\b|keyCode\s*===?\s*229/;

describe('scanSources', () => {
  it('flags a bare isComposing read and a 229 check', () => {
    const dir = mkdtempSync(join(tmpdir(), 'conventions-'));
    writeFileSync(
      join(dir, 'a.ts'),
      'if (e.isComposing) return;\nif (e.keyCode === 229) return;\n',
    );
    writeFileSync(join(dir, 'a.test.ts'), 'e.isComposing;\n');
    expect(scanSources([dir], BARE_COMPOSING, [])).toEqual(['a.ts:1', 'a.ts:2']);
    expect(scanSources([dir], BARE_COMPOSING, ['a.ts'])).toEqual([]);
  });
});

describe('conventions', () => {
  it('no bare composition check outside kernel/events.ts', () => {
    expect(scanSources([BEHAVIORS_SRC, LAB], BARE_COMPOSING, ['kernel/events.ts'])).toEqual([]);
  });
});
