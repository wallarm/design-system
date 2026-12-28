// @rstest-environment node

import { readdirSync } from 'node:fs';
import { basename, resolve } from 'node:path';

import { beforeAll, describe, expect, it } from '@rstest/core';

import { REASON_EVENTS } from '../../kernel/reasons';
import { defined } from '../dom';
import { BEHAVIOR_GROUPS } from './groups';
import { type BehaviorsMetadata, buildMetadata } from './model';
import {
  llmsParts,
  renderBehavior,
  renderLlms,
  renderLlmsFull,
  renderLlmsPart,
  renderPrimitive,
  renderReadme,
  renderReasons,
} from './render';

let meta: BehaviorsMetadata;

const SRC = resolve(__dirname, '../..');

beforeAll(async () => {
  meta = await buildMetadata(resolve(__dirname, '../../..'));
}, 120_000);

const bytes = (text: string) => Buffer.byteLength(text);

describe('docs render', () => {
  it('llms.txt is an index under 6 000 bytes that links every part', () => {
    const llms = renderLlms(meta);
    expect(bytes(llms)).toBeLessThanOrEqual(6_000);
    const linked = [...llms.matchAll(/\]\((llms\/[^)]+)\)/g)].map(m => m[1]);
    expect(linked).toEqual(llmsParts(meta).map(part => `llms/${part.slug}.md`));
  });

  it('every behavior is in exactly one group, and every group name has a page', () => {
    const names = BEHAVIOR_GROUPS.flatMap(group => group.names);
    expect([...names].sort()).toEqual(meta.behaviors.map(b => b.name).sort());
    expect(new Set(names).size).toBe(names.length);
  });

  it('a behavior in a src/behaviors/<slug>/ folder is in the group with that slug', () => {
    const slugs = new Set(BEHAVIOR_GROUPS.map(group => group.slug));
    const entries = readdirSync(resolve(SRC, 'behaviors'), { withFileTypes: true });
    expect(entries.filter(entry => !entry.isDirectory()).map(entry => entry.name)).toEqual([]);
    const folders = entries.map(entry => entry.name);
    expect(folders.filter(folder => !slugs.has(folder))).toEqual([]);
    const misplaced = meta.behaviors.flatMap(b => {
      const slug = /^src\/behaviors\/([^/]+)\//.exec(b.file)?.[1];
      const group = BEHAVIOR_GROUPS.find(g => g.slug === slug);
      return slug && !group?.names.includes(b.name) ? [`${b.file} not in ${slug}`] : [];
    });
    expect(misplaced).toEqual([]);
  });

  // Doc pages are keyed by basename, so a shipped source's name is unique across `src`.
  it('a shipped source basename is unique across src', () => {
    const names = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
      .filter(
        file =>
          /\.tsx?$/.test(file) &&
          !/\.(test|d)\.tsx?$/.test(file) &&
          !/^(tests|contract)\//.test(file),
      )
      .map(file => basename(file).replace(/\.tsx?$/, ''))
      .filter(name => name !== 'index');
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
  });

  it('each part stays under 15 000 bytes, links each page once and only to generated pages', () => {
    const generated = new Set([
      ...meta.primitives.map(p => `primitives/${p.name}.md`),
      ...meta.behaviors.map(b => `behaviors/${b.name}.md`),
      ...meta.guides.map(g => `guides/${g.topic}.md`),
    ]);
    const seen: string[] = [];
    for (const part of llmsParts(meta)) {
      const text = renderLlmsPart(part);
      expect(bytes(text), part.slug).toBeLessThanOrEqual(15_000);
      expect(text).toContain('](../llms.txt)');
      const links = [...text.matchAll(/^- \[[^\]]+\]\(\.\.\/([^)]+)\)/gm)].map(
        ([, link = '']) => link,
      );
      expect(new Set(links).size, part.slug).toBe(links.length);
      for (const link of links) expect(generated.has(link), link).toBe(true);
      seen.push(...links);
    }
    expect(seen.sort()).toEqual([...generated].sort());
    expect(
      renderLlmsPart(
        defined(
          llmsParts(meta).find(p => p.slug === 'guides'),
          'guides',
        ),
      ),
    ).toContain('- [Build a Component](../guides/build-a-component.md): A component the');
  });

  it('llms-full.txt has the intro, then README, reasons and every page exactly once', () => {
    const paths = [
      'README.md',
      'reasons.md',
      ...meta.primitives.map(p => `primitives/${p.name}.md`),
      ...meta.behaviors.map(b => `behaviors/${b.name}.md`),
      ...meta.guides.map(g => `guides/${g.topic}.md`),
    ];
    const full = renderLlmsFull(meta, path => `# ${path}\n\nBody of ${path}.\n`);
    expect(full.startsWith(renderLlms(meta).split('\nStart with ')[0] ?? '')).toBe(true);
    expect(renderLlms(meta)).toContain('](llms-full.txt)');
    const order = [...full.matchAll(/^Page: `docs\/([^`]+)`\.$/gm)].map(([, path = '']) => path);
    expect(order.slice(0, 2)).toEqual(['README.md', 'reasons.md']);
    expect([...order].sort()).toEqual([...paths].sort());
    expect(order).toEqual([
      'README.md',
      'reasons.md',
      ...llmsParts(meta).flatMap(part => part.pages.map(([path]) => path)),
    ]);
    for (const path of paths) {
      expect(full.split(`\n# ${path}\n\nBody of ${path}.\n`).length - 1, path).toBe(1);
    }
  });

  it('a summary in a part is at most 100 characters', () => {
    const summaries = llmsParts(meta).flatMap(part =>
      [...renderLlmsPart(part).matchAll(/^- \[[^\]]+\]\([^)]+\): (.*)$/gm)].map(
        ([, summary = '']) => summary,
      ),
    );
    expect(summaries).toHaveLength(
      meta.primitives.length + meta.behaviors.length + meta.guides.length,
    );
    expect(summaries.filter(summary => summary.length > 100)).toEqual([]);
    // Cut between words.
    expect(summaries.filter(summary => /\s…$/.test(summary))).toEqual([]);
  });

  it('each page stays under 15 000 bytes', () => {
    for (const p of meta.primitives) {
      expect(bytes(renderPrimitive(p)), p.name).toBeLessThanOrEqual(15_000);
    }
    for (const b of meta.behaviors) {
      expect(bytes(renderBehavior(b)), b.name).toBeLessThanOrEqual(15_000);
    }
  });

  it('README links the skill at ../skills/wallarm-ui/SKILL.md', () => {
    expect(renderReadme(meta)).toContain('](../skills/wallarm-ui/SKILL.md)');
  });

  it('README lists every guide', () => {
    for (const g of meta.guides) {
      expect(renderReadme(meta)).toContain(`- [${g.title}](guides/${g.topic}.md)`);
    }
  });

  // Without them an options interface reads as empty, and agents dig through `dist/**/*.d.ts`.
  it('reasons.md lists every reason with its events and the primitives that report it', () => {
    const page = renderReasons(meta, REASON_EVENTS);
    expect(bytes(page)).toBeLessThanOrEqual(15_000);
    for (const reason of Object.keys(REASON_EVENTS)) expect(page).toContain(`- \`${reason}\``);
    expect(page).toMatch(/^- `item-press` \(`MouseEvent`, `KeyboardEvent`\): .*\[listbox\]/m);
    expect(renderLlms(meta)).toContain('](reasons.md)');
    expect(renderReadme(meta)).toContain('](reasons.md)');
  });

  it('a behavior page lists the members of each interface', () => {
    const page = (name: string) =>
      renderBehavior(
        meta.behaviors.find(b => b.name === name) ?? defined(meta.behaviors[0], 'a behavior'),
      );
    expect(page('rovingFocus')).toContain('- `remember?: boolean`: Whether the stop stays on');
    expect(page('rovingFocus')).toContain('- `keys(): string[]`: The keys the keyboard reaches');
    expect(page('mount')).toContain(
      '- `part(slot: string, key?: string): HTMLElement | undefined`: ',
    );
  });

  it('a primitive page lists its import, parts, options and reasons', () => {
    const page = renderPrimitive(
      meta.primitives.find(p => p.name === 'listbox') ?? defined(meta.primitives[0], 'a primitive'),
    );
    expect(page).toContain("import { listbox } from '@wallarm-org/behaviors';");
    expect(page).toContain(
      '- `ListboxItem`: `data-slot="listbox-item"`; role `option`; states `data-disabled`, `data-state`',
    );
    expect(page).toContain('- `orientation` (`string`): Which arrows move focus');
    expect(page).toContain('## Reasons\n\n`imperative`, `item-press`, `list-navigation`.');
  });
});
