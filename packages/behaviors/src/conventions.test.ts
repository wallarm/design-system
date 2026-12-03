// Gates on source conventions that a type or a lint rule can't see.
import { describe, expect, it } from '@rstest/core';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';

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

const PORT_HEADER = '// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.';

/** `a/{x,y}.ts` → `a/x.ts`, `a/y.ts` (one brace group). */
const expandBraces = (token: string): string[] => {
  const group = /\{([^}]*)\}/.exec(token);
  if (!group) return [token];
  const [head, tail] = [token.slice(0, group.index), token.slice(group.index + group[0].length)];
  return (group[1] ?? '').split(',').map(part => `${head}${part}${tail}`);
};

/**
 * Where THIRD_PARTY_NOTICES.md and the port headers under `src` disagree. Each line names our files
 * before its first ' from ': a `src/…` token (which sets the line's directory) or a bare file name
 * resolved against that directory; other tokens with a '/' (design-system paths) are ignored.
 */
function noticesProblems(pkgRoot: string): string[] {
  const named = new Set<string>();
  for (const line of readFileSync(join(pkgRoot, 'THIRD_PARTY_NOTICES.md'), 'utf8').split('\n')) {
    let dir: string | undefined;
    for (const [, token = ''] of (line.split(' from ')[0] ?? '').matchAll(/`([^`]+)`/g)) {
      for (const path of expandBraces(token)) {
        if (!/\.tsx?$/.test(path)) continue;
        if (path.startsWith('src/')) {
          named.add(path);
          dir = posix.dirname(path);
        } else if (!path.includes('/') && dir) named.add(`${dir}/${path}`);
      }
    }
  }
  const firstLine = (rel: string) =>
    readFileSync(join(pkgRoot, rel), 'utf8').split('\n', 1)[0] ?? '';
  const problems: string[] = [];
  for (const rel of named) {
    let line: string;
    try {
      line = firstLine(rel);
    } catch {
      problems.push(`missing: ${rel}`);
      continue;
    }
    if (line !== PORT_HEADER) problems.push(`no header: ${rel}`);
  }
  for (const entry of readdirSync(join(pkgRoot, 'src'), { recursive: true, encoding: 'utf8' })) {
    const rel = `src/${entry.split(sep).join('/')}`;
    if (/\.tsx?$/.test(rel) && !named.has(rel) && firstLine(rel) === PORT_HEADER) {
      problems.push(`unlisted: ${rel}`);
    }
  }
  return problems.sort();
}

describe('noticesProblems', () => {
  it('flags a missing, an unlisted and a headerless file, and expands braces and bare names', () => {
    const dir = mkdtempSync(join(tmpdir(), 'notices-'));
    try {
      const write = (rel: string, text: string) => {
        mkdirSync(dirname(join(dir, rel)), { recursive: true });
        writeFileSync(join(dir, rel), text);
      };
      write('src/a/x.ts', `${PORT_HEADER}\n`);
      write('src/a/x.test.ts', `${PORT_HEADER}\n`);
      write('src/a/y.ts', '// ours\n');
      write('src/a/z.ts', `${PORT_HEADER}\n`);
      write(
        'THIRD_PARTY_NOTICES.md',
        '- `src/a/{x,y}.ts` and `x.test.ts`, from `foo/bar.ts`\n- `src/gone.ts`, from `q.ts`\n',
      );
      expect(noticesProblems(dir)).toEqual([
        'missing: src/gone.ts',
        'no header: src/a/y.ts',
        'unlisted: src/a/z.ts',
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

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

  it('THIRD_PARTY_NOTICES.md names every ported file, and every named file has the header', () => {
    expect(noticesProblems(resolve(__dirname, '..'))).toEqual([]);
  });
});
