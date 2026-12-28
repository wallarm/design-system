import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';

// Gates on source conventions that a type or a lint rule can't see.
import { describe, expect, it } from '@rstest/core';

import { isRecord, prop } from './kernel/narrow';
import { resolveImport } from './tests/imports';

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

/**
 * A composition check outside `isComposing` misses Safari's final IME keydown (L1-16): a property
 * read (dot, bracket or one-line destructuring) or a 229 comparison either way round.
 */
const BARE_COMPOSING =
  /\.isComposing\b|\[\s*['"`]isComposing|\{[^}]*\bisComposing\b[^}]*\}\s*=[^=>]|\b(keyCode|which)\s*[!=]==?\s*229\b|\b229\s*[!=]==?/;

/**
 * The UI SDK commits we port from: `220c1a0` first, then `64223f12`, `c0159a7b` and `c6507be6` for
 * ports made or re-synced since.
 */
const PORT_BASES = ['220c1a0', '64223f12', 'c0159a7b', 'c6507be6'] as const;
type PortBase = (typeof PORT_BASES)[number];

const portHeader = (base: PortBase) =>
  `// Ported from UI SDK (vercel-labs/ui, ${base}), Apache-2.0; modified.`;

/** The base a NOTICES line marks with `(at \`<sha>\`)`, else `220c1a0`. */
const baseOf = (line: string): PortBase =>
  PORT_BASES.find(base => line.includes(`(at \`${base}\`)`)) ?? '220c1a0';

/** `a/{x,y}.ts` → `a/x.ts`, `a/y.ts` (one brace group). */
const expandBraces = (token: string): string[] => {
  const group = /\{([^}]*)\}/.exec(token);
  if (!group) return [token];
  const [head, tail] = [token.slice(0, group.index), token.slice(group.index + group[0].length)];
  return (group[1] ?? '').split(',').map(part => `${head}${part}${tail}`);
};

/** The files a port can be: TS, and since R328 Markdown and CSS, with the header wrapped in their comment. */
const PORTABLE = /\.(tsx?|md|css)$/;
const ROOTS = ['src', 'guides', 'skills'];

/** The port header `rel` must start with: `// …` in TS, `<!-- // … -->` in `.md`, `/* … *\/` in `.css`. */
const headerFor = (rel: string, base: PortBase) => {
  const header = portHeader(base);
  if (rel.endsWith('.md')) return `<!-- ${header} -->`;
  if (rel.endsWith('.css')) return `/* ${header.slice(3)} */`;
  return header;
};

/**
 * Where THIRD_PARTY_NOTICES.md and the port headers under `src`, `guides` and `skills` disagree.
 * Each line names our files before its first ' from ': a token under one of those roots (which
 * sets the line's directory) or a bare file name resolved against that directory; other tokens
 * with a '/' (design-system paths) are ignored. A line marked ``(at `<sha>`)`` wants that sha's
 * header on its files, any other line the `220c1a0` one, in the file's own comment form (R328).
 */
function noticesProblems(pkgRoot: string): string[] {
  const named = new Map<string, Set<PortBase>>();
  for (const line of readFileSync(join(pkgRoot, 'THIRD_PARTY_NOTICES.md'), 'utf8').split('\n')) {
    const base = baseOf(line);
    const name = (path: string) => named.set(path, (named.get(path) ?? new Set()).add(base));
    let dir: string | undefined;
    for (const [, token = ''] of (line.split(' from ')[0] ?? '').matchAll(/`([^`]+)`/g)) {
      for (const path of expandBraces(token)) {
        if (!PORTABLE.test(path)) continue;
        if (ROOTS.some(root => path.startsWith(`${root}/`))) {
          name(path);
          dir = posix.dirname(path);
        } else if (!path.includes('/') && dir) name(`${dir}/${path}`);
      }
    }
  }
  // A SKILL.md opens with YAML front matter (loaders want `---` on line 1): its header follows it.
  const firstLine = (rel: string) =>
    readFileSync(join(pkgRoot, rel), 'utf8')
      .replace(/^---\n[\s\S]*?\n---\n/, '')
      .split('\n', 1)[0] ?? '';
  const hasHeader = (rel: string, line: string) =>
    PORT_BASES.some(base => line === headerFor(rel, base));
  const problems: string[] = [];
  for (const [rel, bases] of named) {
    let line: string;
    try {
      line = firstLine(rel);
    } catch {
      problems.push(`missing: ${rel}`);
      continue;
    }
    const [base] = bases;
    if (bases.size > 1) problems.push(`conflicting base: ${rel}`);
    else if (!hasHeader(rel, line)) problems.push(`no header: ${rel}`);
    else if (base && line !== headerFor(rel, base)) {
      problems.push(`wrong header: ${rel} (want ${base})`);
    }
  }
  for (const root of ROOTS) {
    if (!existsSync(join(pkgRoot, root))) continue;
    for (const entry of readdirSync(join(pkgRoot, root), { recursive: true, encoding: 'utf8' })) {
      const rel = `${root}/${entry.split(sep).join('/')}`;
      if (PORTABLE.test(rel) && !named.has(rel) && hasHeader(rel, firstLine(rel))) {
        problems.push(`unlisted: ${rel}`);
      }
    }
  }
  return problems.sort();
}

const stripComments = (code: string) =>
  code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/** `[exported, original]` for each name of a `{ … }` list, `type ` prefixes and `a as b` aliases included. */
const listNames = (list: string): [string, string][] =>
  list
    .split(',')
    .map(part => part.trim().replace(/^type\s+/, ''))
    .filter(Boolean)
    .map(part => {
      const [original = '', exported = original] = part.split(/\s+as\s+/);
      return [exported, original];
    });

const escapeName = (name: string) => name.replace(/\$/g, '\\$');

/** Where `name` is declared, following `export { … } from`, local aliases and import-then-export bindings. */
function declarationOf(file: string, name: string): { file: string; index?: number } {
  const raw = readFileSync(file, 'utf8');
  const code = stripComments(raw);
  for (const m of code.matchAll(
    /\bexport\s+(?:type\s+)?\{([^}]*)\}(?:\s*from\s*['"]([^'"]+)['"])?/g,
  )) {
    const hit = listNames(m[1] ?? '').find(([exported]) => exported === name);
    if (!hit) continue;
    const [, original] = hit;
    if (m[2]) {
      const next = resolveImport(file, m[2]);
      return next ? declarationOf(next, original) : { file };
    }
    for (const imp of code.matchAll(
      /\bimport\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g,
    )) {
      const bound = listNames(imp[1] ?? '').find(([local]) => local === original);
      const next = bound && resolveImport(file, imp[2] ?? '');
      if (bound && next) return declarationOf(next, bound[1]);
    }
    return declarationAt(file, raw, original);
  }
  return declarationAt(file, raw, name);
}

function declarationAt(file: string, raw: string, name: string): { file: string; index?: number } {
  const n = escapeName(name);
  const single = new RegExp(
    // A factory's `/*! @__NO_SIDE_EFFECTS__ */` (rslib.config.ts) sits between its TSDoc and itself.
    `^(/\\*! @__NO_SIDE_EFFECTS__ \\*/\\s+)?(export\\s+)?(declare\\s+)?(async\\s+)?(function\\*?|const|let|class|interface|type|enum)\\s+${n}\\b`,
    'm',
  );
  const destructured = new RegExp(`^export\\s+const\\s*\\{[^}]*\\b${n}\\b[^}]*\\}\\s*=`, 'm');
  const index = single.exec(raw)?.index ?? destructured.exec(raw)?.index;
  return { file, index };
}

/** Whether the comment that ends right before `index` (whitespace only between) is a `/** … *\/` block with a stability tag. */
const tagged = (raw: string, index: number): boolean => {
  const before = raw.slice(0, index).trimEnd();
  if (!before.endsWith('*/')) return false;
  const doc = before.slice(before.lastIndexOf('/*'));
  return doc.startsWith('/**') && /@(stable|experimental)\b/.test(doc);
};

/**
 * One problem per entry export whose declaration has no `@stable` / `@experimental` TSDoc tag (X-08, R237).
 * Entries are the `development` targets of `package.json` `exports`; files are relative to `pkgRoot`.
 */
function stabilityProblems(pkgRoot: string): string[] {
  const manifest: unknown = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8'));
  const exports = prop(manifest, 'exports');
  const problems: string[] = [];
  for (const [entryKey, target] of Object.entries(isRecord(exports) ? exports : {})) {
    const development = prop(target, 'development');
    if (typeof development !== 'string' || !development) continue;
    const entry = join(pkgRoot, development);
    const code = stripComments(readFileSync(entry, 'utf8'));
    for (const m of code.matchAll(/\bexport\s+(?:type\s+)?\{([^}]*)\}/g)) {
      for (const [name] of listNames(m[1] ?? '')) {
        const found = declarationOf(entry, name);
        const rel = relative(pkgRoot, found.file).split(sep).join('/');
        if (found.index === undefined) {
          problems.push(`${entryKey} ${name}: no declaration (${rel})`);
        } else if (!tagged(readFileSync(found.file, 'utf8'), found.index)) {
          problems.push(`${entryKey} ${name}: untagged (${rel})`);
        }
      }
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
      write('src/a/x.ts', `${portHeader('220c1a0')}\n`);
      write('src/a/x.test.ts', `${portHeader('220c1a0')}\n`);
      write('src/a/y.ts', '// ours\n');
      write('src/a/z.ts', `${portHeader('220c1a0')}\n`);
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

  /** `noticesProblems` of a temp package root holding `files` (`THIRD_PARTY_NOTICES.md` among them). */
  const problemsOf = (files: Record<string, string>): string[] => {
    const dir = mkdtempSync(join(tmpdir(), 'notices-'));
    try {
      for (const [rel, text] of Object.entries(files)) {
        mkdirSync(dirname(join(dir, rel)), { recursive: true });
        writeFileSync(join(dir, rel), text);
      }
      return noticesProblems(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };

  it('a line at 64223f12 needs the 64223f12 header', () => {
    expect(
      problemsOf({
        'THIRD_PARTY_NOTICES.md': '- `src/a.ts` (at `64223f12`), from x\n',
        'src/a.ts': `${portHeader('220c1a0')}\n`,
      }),
    ).toEqual(['wrong header: src/a.ts (want 64223f12)']);
  });

  it('a line at c0159a7b needs the c0159a7b header', () => {
    expect(
      problemsOf({
        'THIRD_PARTY_NOTICES.md': '- `src/a.ts` (at `c0159a7b`), from x\n',
        'src/a.ts': `${portHeader('64223f12')}\n`,
      }),
    ).toEqual(['wrong header: src/a.ts (want c0159a7b)']);
  });

  it('a line without the marker needs the 220c1a0 header', () => {
    expect(
      problemsOf({
        'THIRD_PARTY_NOTICES.md': '- `src/b.ts`, from y; fixes from 64223f12: abc1234\n',
        'src/b.ts': `${portHeader('64223f12')}\n`,
      }),
    ).toEqual(['wrong header: src/b.ts (want 220c1a0)']);
  });

  it('a file with either header that no line names is unlisted', () => {
    expect(
      problemsOf({
        'THIRD_PARTY_NOTICES.md': '',
        'src/c.ts': `${portHeader('64223f12')}\n`,
      }),
    ).toEqual(['unlisted: src/c.ts']);
  });

  it('a named file without a header has none', () => {
    expect(
      problemsOf({
        'THIRD_PARTY_NOTICES.md': '- `src/d.ts`, from z\n',
        'src/d.ts': '// ours\n',
      }),
    ).toEqual(['no header: src/d.ts']);
  });

  it('a guides/x.md listed in NOTICES with an HTML-comment header passes', () => {
    expect(
      problemsOf({
        'THIRD_PARTY_NOTICES.md': '- `guides/x.md` (at `64223f12`), from y\n',
        'guides/x.md': `<!-- ${portHeader('64223f12')} -->\n# X\n`,
      }),
    ).toEqual([]);
  });

  it('a guides/x.md listed in NOTICES without the header fails (no header)', () => {
    expect(
      problemsOf({
        'THIRD_PARTY_NOTICES.md': '- `guides/x.md` (at `64223f12`), from y\n',
        'guides/x.md': `${portHeader('64223f12')}\n# X\n`,
      }),
    ).toEqual(['no header: guides/x.md']);
  });

  it('a .css port with a CSS-comment header passes', () => {
    expect(
      problemsOf({
        'THIRD_PARTY_NOTICES.md': '- `src/layer.css` (at `64223f12`), from y\n',
        'src/layer.css': `/* ${portHeader('64223f12').slice(3)} */\n`,
      }),
    ).toEqual([]);
  });

  it('an unlisted skills/**/*.md with a header is reported unlisted', () => {
    expect(
      problemsOf({
        'THIRD_PARTY_NOTICES.md': '',
        'skills/wallarm-ui/references/a.md': `<!-- ${portHeader('64223f12')} -->\n`,
      }),
    ).toEqual(['unlisted: skills/wallarm-ui/references/a.md']);
  });

  it('a skills/**/SKILL.md carries its header on the line after its front matter', () => {
    const notices = '- `skills/s/SKILL.md` (at `64223f12`), from y\n';
    const front = '---\nname: s\ndescription: Use when x.\n---\n';
    expect(
      problemsOf({
        'THIRD_PARTY_NOTICES.md': notices,
        'skills/s/SKILL.md': `${front}<!-- ${portHeader('64223f12')} -->\n# S\n`,
      }),
    ).toEqual([]);
    expect(
      problemsOf({ 'THIRD_PARTY_NOTICES.md': notices, 'skills/s/SKILL.md': `${front}# S\n` }),
    ).toEqual(['no header: skills/s/SKILL.md']);
  });

  it('a file named by a marked and an unmarked line has a conflicting base', () => {
    const marked = '- `src/e.ts` (at `64223f12`), from x';
    const unmarked = '- The `f` addition to `src/e.ts`, from y';
    for (const notices of [`${marked}\n${unmarked}\n`, `${unmarked}\n${marked}\n`]) {
      expect(
        problemsOf({
          'THIRD_PARTY_NOTICES.md': notices,
          'src/e.ts': `${portHeader('64223f12')}\n`,
        }),
      ).toEqual(['conflicting base: src/e.ts']);
    }
  });
});

describe('stabilityProblems', () => {
  const fixture = (files: Record<string, string>, run: (dir: string) => void) => {
    const dir = mkdtempSync(join(tmpdir(), 'stability-'));
    try {
      for (const [rel, text] of Object.entries(files)) writeFileSync(join(dir, rel), text);
      run(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const pkg = '{"exports":{".":{"development":"./index.ts"}}}';

  it('follows aliases into a destructured declaration', () => {
    const files = {
      'package.json': pkg,
      'index.ts': "export { Root as XRoot, Item as XItem } from './parts';\n",
      'parts.ts': "export { Root, Item } from './x';\n",
      'x.ts': '/** @stable */\nexport const { Root, Item } = make();\n',
    };
    fixture(files, dir => expect(stabilityProblems(dir)).toEqual([]));
    fixture({ ...files, 'x.ts': 'export const { Root, Item } = make();\n' }, dir =>
      expect(stabilityProblems(dir)).toEqual([
        '. XItem: untagged (x.ts)',
        '. XRoot: untagged (x.ts)',
      ]),
    );
  });

  it('reads a function, an interface and a local alias', () => {
    const files = {
      'package.json': pkg,
      'index.ts': "export { f, type I, g } from './a';\n",
      'a.ts':
        '/**\n * F.\n * @stable\n */\nexport async function f() {}\n/** @experimental */\nexport interface I {}\n/** @stable */\nconst h = 1;\nexport { h as g };\n',
    };
    fixture(files, dir => expect(stabilityProblems(dir)).toEqual([]));
    fixture(
      {
        ...files,
        'a.ts':
          '/** F. */\nexport async function f() {}\nexport interface I {}\nconst h = 1;\nexport { h as g };\n',
      },
      dir =>
        expect(stabilityProblems(dir)).toEqual([
          '. I: untagged (a.ts)',
          '. f: untagged (a.ts)',
          '. g: untagged (a.ts)',
        ]),
    );
  });

  it('follows an import-then-export binding', () => {
    const files = {
      'package.json': pkg,
      'index.ts': "export { y } from './b';\n",
      'b.ts': "import { y } from './c';\nexport { y };\n",
      'c.ts': '/** @experimental */\nexport function y() {}\n',
    };
    fixture(files, dir => expect(stabilityProblems(dir)).toEqual([]));
    fixture({ ...files, 'c.ts': 'export function y() {}\n' }, dir =>
      expect(stabilityProblems(dir)).toEqual(['. y: untagged (c.ts)']),
    );
  });

  it('does not credit an earlier doc block across a plain comment', () => {
    fixture(
      {
        'package.json': pkg,
        'index.ts': "export { f } from './a';\n",
        'a.ts': '/** @stable */\nfunction g() {}\n/* internal */\nexport function f() {}\n',
      },
      dir => expect(stabilityProblems(dir)).toEqual(['. f: untagged (a.ts)']),
    );
  });

  it('reports an untagged type export and a missing declaration', () => {
    fixture(
      {
        'package.json': pkg,
        'index.ts': "export type { T } from './t';\nexport { gone } from './t';\n",
        't.ts': '// T.\nexport type T = string;\n',
      },
      dir =>
        expect(stabilityProblems(dir)).toEqual([
          '. T: untagged (t.ts)',
          '. gone: no declaration (t.ts)',
        ]),
    );
  });
});

describe('scanSources', () => {
  it('flags a bare isComposing read and a 229 check', () => {
    const dir = mkdtempSync(join(tmpdir(), 'conventions-'));
    writeFileSync(
      join(dir, 'a.ts'),
      [
        'if (e.isComposing) return;',
        'if (e.keyCode === 229) return;',
        'if (e.keyCode !== 229) return;',
        'const { isComposing: c } = e;',
        'if (e.which == 229) return;',
        "if (e['isComposing']) return;",
        'if (229 === e.keyCode) return;',
        "import { isComposing } from './events';",
        'if (isComposing(e)) return;',
        '',
      ].join('\n'),
    );
    writeFileSync(join(dir, 'a.test.ts'), 'e.isComposing;\n');
    expect(scanSources([dir], BARE_COMPOSING, [])).toEqual([
      'a.ts:1',
      'a.ts:2',
      'a.ts:3',
      'a.ts:4',
      'a.ts:5',
      'a.ts:6',
      'a.ts:7',
    ]);
    expect(scanSources([dir], BARE_COMPOSING, ['a.ts'])).toEqual([]);
  });
});

describe('conventions', () => {
  it('no bare composition check outside kernel/events.ts and the IME test harness', () => {
    // testing/patternContext.ts fakes Safari's 229 keydown for the IME pattern check.
    expect(
      scanSources([BEHAVIORS_SRC, LAB], BARE_COMPOSING, [
        'kernel/events.ts',
        'testing/patternContext.ts',
      ]),
    ).toEqual([]);
  });

  it('THIRD_PARTY_NOTICES.md names every ported file, and every named file has the header', () => {
    expect(noticesProblems(resolve(__dirname, '..'))).toEqual([]);
  });

  it('every public export is tagged @stable or @experimental', () => {
    expect(stabilityProblems(resolve(__dirname, '..'))).toEqual([]);
  });
});
