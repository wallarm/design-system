import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// The hand-written guides' code compiles against today's API (R319): every fenced `ts`/`tsx`
// block of `guides/*.md`, unless its first line is `// not checked`, typechecks under `--strict`
// with `@wallarm-org/behaviors*` mapped to `src`. A block titled ```` ```ts title="rating.ts" ````
// is that file, so a later block of the same guide imports it (`./rating`).
import { describe, expect, it } from '@rstest/core';

import { prop } from '../../kernel/narrow';

const ROOT = resolve(__dirname, '../../..');
const GUIDES = join(ROOT, 'guides');
// Inside the package, so `react`, `@types/*` and the testing libraries resolve from its node_modules.
const OUT = join(ROOT, 'node_modules/.cache/guide-snippets');
const PAGE_BUDGET = 15_000;

/** The guide topics (file basenames): what MCP `get_behaviors_guide(topic)` takes. */
const TOPICS = [
  'agents',
  'build-a-component',
  'compose-behaviors',
  'controllers',
  'customize-a-behavior',
  'define-a-primitive',
  'forms',
  'number',
  'overlays-from-other-code',
  'platform',
  'ssr-and-rtl',
  'testing',
  'text',
];

interface Snippet {
  guide: string;
  /** Its file in the guide's folder: the block's `title`, else `block-<n>.<lang>`. */
  file: string;
  code: string;
}

const guideText = (topic: string) => readFileSync(join(GUIDES, `${topic}.md`), 'utf8');

/** Every guide and skill reference. */
function agentTexts(): string[] {
  const skill = join(ROOT, 'skills/wallarm-ui/references');
  return [
    ...TOPICS.map(topic => guideText(topic)),
    ...readdirSync(skill).map(name => readFileSync(join(skill, name), 'utf8')),
  ];
}

/** The fenced `ts`/`tsx` blocks of a guide, in order. */
function snippetsOf(guide: string, text: string): Snippet[] {
  return [...text.matchAll(/^```(tsx?)([^\n]*)\n([\s\S]*?)^```/gm)].map((m, index) => ({
    guide,
    file: /title="([^"]+)"/.exec(m[2] ?? '')?.[1] ?? `block-${index}.${m[1]}`,
    code: m[3] ?? '',
  }));
}

const checked = (snippet: Snippet) => !snippet.code.startsWith('// not checked');

const entry = (sub: string) => join(ROOT, 'src', sub, 'index.ts');

describe('guides', () => {
  it('there is a guide for every topic, and nothing else', () => {
    const files = readdirSync(GUIDES)
      .filter(name => name.endsWith('.md'))
      .map(name => name.slice(0, -3))
      .sort();
    expect(files).toEqual(TOPICS);
  });

  it('every guide fits the page budget', () => {
    const over = TOPICS.map(topic => [topic, Buffer.byteLength(guideText(topic))] as const).filter(
      ([, size]) => size > PAGE_BUDGET,
    );
    expect(over).toEqual([]);
  });

  // buttonBaseRecipe has no defaults and takes its display from `fullWidth`: a call without it
  // leaves the button inline-block, so its gap and centering don't apply (DS ButtonBase passes false).
  it('every buttonBaseRecipe call in the guides and the skill passes fullWidth', () => {
    const calls = agentTexts().flatMap(text => text.match(/buttonBaseRecipe\(\{[^}]*\}\)/g) ?? []);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.filter(call => !call.includes('fullWidth'))).toEqual([]);
  });

  // Under 3:1 on the light theme's hover and pressed fills (measured in a browser).
  it('no snippet that styles a button uses an icon ink that fades on hover', () => {
    const buttons = agentTexts()
      .flatMap(text => snippetsOf('', text))
      .filter(({ code }) => code.includes('buttonRecipe('));
    expect(buttons.length).toBeGreaterThan(0);
    for (const { code } of buttons) expect(code).not.toMatch(/text-icon-(warning|success|brand)/);
  });

  it('build-a-component ships compound parts with a test-id cascade, analytics and checkComponent', () => {
    const shown = snippetsOf('build-a-component', guideText('build-a-component')).filter(checked);
    const file = (name: string) => shown.find(s => s.file === name)?.code ?? `no ${name}`;
    // One file per part, each taking className, ref and every other prop; the consumer writes the
    // stars, so no part leaves out `children`.
    for (const part of ['Rating.tsx', 'RatingStar.tsx']) {
      expect(file(part)).toMatch(/\{ className, \.\.\.props \}/);
      expect(file(part)).toContain('{...props}');
      expect(file(part)).toContain('cn(');
      expect(file(part)).not.toContain("'children'");
    }
    expect(file('RatingStar.tsx')).toContain('useTestId(`star-${props.value}`)');
    expect(file('index.ts')).toMatch(
      /Rating, type RatingProps[\s\S]*RatingStar, type RatingStarProps/,
    );
    expect(file('Usage.tsx')).toContain('<RatingStar');
    expect(file('Rating.test.tsx')).toContain('checkComponent(');
    expect(file('Rating.test.tsx')).toContain('data-analytics-id');
    expect(file('Rating.test.tsx')).toContain('RatingStar: (extra, part)');
  });

  // Agents copy the rating from either guide, so both show the fixture `packedManifest.test.ts` runs.
  it('both rating guides show the tested ratingPrimitive.ts', () => {
    const body = (code = '') =>
      /export type RatingReason[\s\S]*?^\}\);$/m.exec(code)?.[0] ?? 'no rating';
    const tested = body(readFileSync(join(ROOT, 'scripts/fixtures/consumer-primitive.ts'), 'utf8'));
    for (const topic of ['build-a-component', 'define-a-primitive']) {
      const shown = snippetsOf(topic, guideText(topic)).find(s => s.file === 'ratingPrimitive.ts');
      expect(body(shown?.code), topic).toBe(tested);
    }
  });

  it('every ts and tsx block compiles under --strict', () => {
    const all = TOPICS.flatMap(topic => snippetsOf(topic, guideText(topic)));
    expect(all.filter(checked).length).toBeGreaterThan(TOPICS.length);
    rmSync(OUT, { recursive: true, force: true });
    const pathOf = (s: Snippet) => join(OUT, s.guide, s.file);
    // A titled block that isn't checked is still written, so a checked block may import it (like
    // a recipes file importing the design system, which this package doesn't resolve).
    for (const s of all.filter(s => checked(s) || !s.file.startsWith('block-'))) {
      mkdirSync(dirname(pathOf(s)), { recursive: true });
      writeFileSync(pathOf(s), s.code);
    }
    // The design system isn't a dependency here: `skill.test.ts` checks the names it exports.
    const ambient = join(OUT, 'design-system.d.ts');
    writeFileSync(ambient, "declare module '@wallarm-org/design-system/*';\n");
    const unchecked = new Set(all.filter(s => !checked(s)).map(pathOf));
    writeFileSync(
      join(OUT, 'tsconfig.json'),
      JSON.stringify({
        extends: join(ROOT, 'tsconfig.json'),
        compilerOptions: {
          // Declarations, as a consumer's library build emits them: an exported `createParts`
          // whose state type isn't exported can't be named (TS4023).
          noEmit: false,
          declaration: true,
          emitDeclarationOnly: true,
          outDir: join(OUT, 'types'),
          strict: true,
          incremental: false,
          rootDir: ROOT,
          paths: {
            '@wallarm-org/behaviors': [join(ROOT, 'src/index.ts')],
            '@wallarm-org/behaviors/react': [entry('react')],
            '@wallarm-org/behaviors/testing': [entry('testing')],
            '@wallarm-org/behaviors/agent': [entry('agent')],
          },
        },
        include: [],
        files: [...all.filter(checked).map(pathOf), ambient, join(ROOT, 'src/rstest-env.d.ts')],
      }),
    );
    let output = '';
    try {
      execFileSync(join(ROOT, 'node_modules/.bin/tsc'), ['-p', join(OUT, 'tsconfig.json')], {
        cwd: OUT,
        encoding: 'utf8',
      });
    } catch (error) {
      output = String(prop(error, 'stdout') ?? error);
    }
    // Errors read `guides/<topic>.md (<file>)`, not the temp path.
    const reported = output.split('\n').filter(line => /error TS\d+/.test(line));
    // A failure with no TS error (no compiler, a crash) fails as it is.
    if (output && !reported.length) reported.push(output);
    const errors = reported
      .filter(line => ![...unchecked].some(file => resolve(OUT, line.split('(')[0] ?? '') === file))
      .map(line => line.replace(/^([\w-]+)\/([^(]+)/, 'guides/$1.md ($2) '));
    expect(errors).toEqual([]);
  }, 120_000);
});
