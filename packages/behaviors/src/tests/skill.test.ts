// @rstest-environment node

import { existsSync, readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

// The shipped `wallarm-ui` skill (R320): its front matter, its links into the generated docs, and
// every name its code blocks import, so the skill can't drift from the package and the recipes.
import { beforeAll, describe, expect, it } from '@rstest/core';

import * as agentEntry from '../agent/index';
import * as rootEntry from '../index';
import * as reactEntry from '../react/index';
import * as testingEntry from '../testing/index';
import { type BehaviorsMetadata, buildMetadata } from './docs/model';
import { llmsParts } from './docs/render';

const PKG = resolve(__dirname, '../..');
const REPO = resolve(PKG, '../..');
const DS = join(REPO, 'packages/design-system');
const SKILL = join(PKG, 'skills/wallarm-ui');
const DOCS = join(PKG, 'docs');
const INSTALLED_DOCS = 'node_modules/@wallarm-org/behaviors/docs/';
const GUIDELINE =
  'node_modules/@wallarm-org/design-system/dist/guidelines/foundations/custom-components.md';

const ENTRIES: Record<string, object> = {
  '@wallarm-org/behaviors': rootEntry,
  '@wallarm-org/behaviors/react': reactEntry,
  '@wallarm-org/behaviors/testing': testingEntry,
  '@wallarm-org/behaviors/agent': agentEntry,
};

const files = readdirSync(SKILL, { recursive: true, encoding: 'utf8' })
  .filter(name => name.endsWith('.md'))
  .map(name => name.split(sep).join('/'))
  .sort();
const text = (rel: string) => readFileSync(join(SKILL, rel), 'utf8');
const references = files.filter(name => name.startsWith('references/'));

/** Markdown link targets, without the anchor, that point at a file (not a URL or an anchor). */
const linksOf = (md: string) =>
  [...md.matchAll(/\]\(([^)\s]+)\)/g)]
    .map(m => (m[1] ?? '').split('#')[0] ?? '')
    .filter(target => target && !/^[a-z]+:/.test(target));

const codeBlocks = (md: string) =>
  [...md.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm)].map(m => m[1] ?? '');

/** `[name, module]` for each value (not type) name a code block imports from a named module. */
function importedNames(md: string): [string, string][] {
  const found: [string, string][] = [];
  for (const code of codeBlocks(md)) {
    for (const m of code.matchAll(/import\s+(type\s+)?\{([^}]*)\}\s+from\s+'([^']+)'/g)) {
      if (m[1]) continue;
      for (const part of (m[2] ?? '').split(',')) {
        const name = part.trim().split(/\s+as\s+/)[0] ?? '';
        if (name && !name.startsWith('type ')) found.push([name, m[3] ?? '']);
      }
    }
  }
  return found;
}

let meta: BehaviorsMetadata;
let generated: Set<string>;

beforeAll(async () => {
  meta = await buildMetadata(PKG);
  generated = new Set([
    'llms.txt',
    ...llmsParts(meta).map(part => `llms/${part.slug}.md`),
    'README.md',
    'reasons.md',
    ...meta.primitives.map(p => `primitives/${p.name}.md`),
    ...meta.behaviors.map(b => `behaviors/${b.name}.md`),
    ...meta.guides.map(g => `guides/${g.topic}.md`),
  ]);
}, 120_000);

describe('the wallarm-ui skill', () => {
  it('SKILL.md has name wallarm-ui and a "Use when" description', () => {
    const front = /^---\n([\s\S]*?)\n---\n/.exec(text('SKILL.md'))?.[1] ?? '';
    expect(front).toMatch(/^name: wallarm-ui$/m);
    expect(front).toMatch(/^description: .*Use when /m);
  });

  it('every reference SKILL.md links exists, and SKILL.md links every reference', () => {
    const linked = linksOf(text('SKILL.md')).filter(target => target.startsWith('references/'));
    for (const target of linked) expect(existsSync(join(SKILL, target)), target).toBe(true);
    expect([...new Set(linked)].sort()).toEqual(references);
  });

  it('every relative or node_modules/@wallarm-org/behaviors/docs link resolves to a guide or a generated page name', () => {
    const problems: string[] = [];
    for (const rel of files) {
      const md = text(rel);
      for (const target of linksOf(md)) {
        const abs = resolve(dirname(join(SKILL, rel)), target);
        const inDocs = relative(DOCS, abs).split(sep).join('/');
        const ok = inDocs.startsWith('..') ? existsSync(abs) : generated.has(inDocs);
        if (!ok) problems.push(`${rel}: ${target}`);
      }
      for (const m of md.matchAll(/node_modules\/@wallarm-org\/behaviors\/docs\/([\w./-]*\w)/g)) {
        if (!generated.has(m[1] ?? '')) problems.push(`${rel}: ${INSTALLED_DOCS}${m[1]}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('every name imported from @wallarm-org/behaviors(/react|/testing|/agent) in a code block is a runtime export of that entry', () => {
    const problems: string[] = [];
    for (const rel of files) {
      for (const [name, from] of importedNames(text(rel))) {
        const entry = ENTRIES[from];
        if (entry && !(name in entry)) problems.push(`${rel}: ${name} from ${from}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('every name imported from @wallarm-org/design-system/recipes is a key of $DS/src/recipes/index.ts', () => {
    const source = readFileSync(join(DS, 'src/recipes/index.ts'), 'utf8');
    const exported = new Set([...source.matchAll(/^export const (\w+)/gm)].map(m => m[1]));
    const imported = files.flatMap(rel =>
      importedNames(text(rel))
        .filter(([, from]) => from === '@wallarm-org/design-system/recipes')
        .map(([name]) => `${rel}: ${name}`),
    );
    expect(imported.length).toBeGreaterThan(0);
    expect(imported.filter(line => !exported.has(line.split(': ')[1]))).toEqual([]);
  });

  it('the .claude/skills symlink points at the package skill', () => {
    const link = join(REPO, '.claude/skills/wallarm-ui');
    expect(readlinkSync(link)).toBe('../../packages/behaviors/skills/wallarm-ui');
    expect(readFileSync(join(link, 'SKILL.md'), 'utf8')).toBe(text('SKILL.md'));
  });

  it('no page claims repeated parts get their key in the test id automatically', () => {
    const pages = [
      ...files.map(text),
      readFileSync(join(PKG, 'guides/build-a-component.md'), 'utf8'),
    ];
    for (const md of pages) expect(md).not.toMatch(/plus its key when repeated/);
    for (const rel of ['SKILL.md', 'references/create-component.md']) {
      expect(text(rel), rel).toContain('adds its key with `useTestId` (`{testId}--star-3`)');
    }
  });

  it('patterns names every input-family primitive and its links resolve', () => {
    const md = text('references/patterns.md');
    for (const name of [
      'combobox',
      'autocomplete',
      'tokenInput',
      'triggerMenu',
      'createListbox',
      'createStickToBottom',
      'agentCommands',
    ]) {
      expect(md, name).toContain(name);
    }
    // The pages the build writes under `docs/`, by their path there.
    const linked = linksOf(md).map(target =>
      relative(DOCS, resolve(join(SKILL, 'references'), target))
        .split(sep)
        .join('/'),
    );
    expect(linked.filter(page => !generated.has(page))).toEqual([]);
    expect(linked).toEqual(
      expect.arrayContaining([
        'primitives/combobox.md',
        'primitives/autocomplete.md',
        'primitives/tokenInput.md',
        'primitives/triggerMenu.md',
        'behaviors/listbox.md',
        'behaviors/stickToBottom.md',
        'behaviors/commands.md',
      ]),
    );
  });

  it('the skill names the phase 4 behaviors and its links resolve', () => {
    const named: Record<string, string[]> = {
      'references/patterns.md': [
        'createGridFocus',
        'createCellRange',
        'createPreview',
        'bindPanel',
        'useAction',
        'dismissible',
        'inputHints',
      ],
      'references/agent-ready.md': ['preview', 'gateActions'],
      'references/testing.md': ['trackLeaks', 'axe'],
    };
    for (const [rel, names] of Object.entries(named)) {
      for (const name of names) expect(text(rel), `${rel}: ${name}`).toContain(name);
    }
    const linked = linksOf(text('references/patterns.md')).map(target =>
      relative(DOCS, resolve(join(SKILL, 'references'), target))
        .split(sep)
        .join('/'),
    );
    expect(linked.filter(page => !generated.has(page))).toEqual([]);
    expect(linked).toEqual(
      expect.arrayContaining([
        'behaviors/gridFocus.md',
        'behaviors/cellRange.md',
        'behaviors/preview.md',
        'behaviors/panel.md',
        'behaviors/useAction.md',
        'guides/customize-a-behavior.md',
        'guides/forms.md',
      ]),
    );
  });

  it('styles.md names the offline guideline path next to the MCP route', () => {
    expect(text('references/styles.md')).toContain(GUIDELINE);
    expect(text('references/styles.md')).toContain("get_guideline({ slug: 'custom-components' })");
  });

  // Gaps the §8 scratch-consumer run found: the stylesheet, and Testing Library's cleanup under rstest.
  it('styles.md shows the app stylesheet with layer.css first, and testing.md a setup file with cleanup', () => {
    const css = codeBlocks(text('references/styles.md')).find(code => code.includes('@import'));
    expect(css?.trim().split('\n')[0]).toBe("@import '@wallarm-org/behaviors/layer.css';");
    expect(css).toContain("@import '@wallarm-org/design-system/theme';");
    expect(text('references/testing.md')).toMatch(/setupFiles: \['\.\/src\/setup\.ts'\]/);
    // One setup file, so no one has to merge two.
    const setups = codeBlocks(text('references/testing.md')).filter(c => c.includes('afterEach('));
    expect(setups).toHaveLength(1);
    for (const part of ['cleanup();', 'collectNameWarnings()', 'ResizeObserver']) {
      expect(setups[0]).toContain(part);
    }
  });

  // The DS build writes `dist/guidelines`; without it the path can't be checked here.
  it.skipIf(!existsSync(join(DS, 'dist')))(
    'the offline guideline path resolves in $DS/dist (skipped when the design system is not built)',
    () => {
      const built = join(DS, GUIDELINE.replace('node_modules/@wallarm-org/design-system/', ''));
      expect(existsSync(built), built).toBe(true);
    },
  );
});
