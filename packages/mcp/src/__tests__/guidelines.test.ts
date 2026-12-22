import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

import { describe, expect, it } from '@rstest/core';
import { designSystemMetadataSchema, guidelinesMetadataSchema } from '@wallarm-org/mcp-core';

import { loadGuidelines, loadMetadata } from '../metadata';
import { getComponent, getComponentText } from '../tools/get-component';
import {
  buildInstructions,
  formatGuidelineList,
  formatRelatedGuidelines,
  getGuidelineText,
  listGuidelines,
  nearestSlugs,
  relatedGuidelines,
} from '../tools/guidelines';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COMPONENTS_PATH = path.join(__dirname, 'fixtures/components.json');
const guidelines = guidelinesMetadataSchema.parse(
  JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/guidelines.json'), 'utf-8')),
);
const metadata = designSystemMetadataSchema.parse(
  JSON.parse(fs.readFileSync(COMPONENTS_PATH, 'utf-8')),
);

describe('loading', () => {
  it('loads guidelines.json next to the resolved components.json', async () => {
    const { metadataPath } = await loadMetadata([
      'node',
      'mcp',
      '--metadata-path',
      COMPONENTS_PATH,
    ]);
    expect(loadGuidelines(metadataPath)?.guidelines.length).toBe(guidelines.guidelines.length);
  });

  it('ignores a malformed or incompatible guidelines.json instead of throwing', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-'));
    const file = path.join(dir, 'guidelines.json');
    const warnings: string[] = [];
    const warn = (m: string) => warnings.push(m);
    fs.writeFileSync(file, '{ truncated');
    expect(loadGuidelines(path.join(dir, 'components.json'), warn)).toBeUndefined();
    fs.writeFileSync(file, JSON.stringify({ version: '1.0.0' }));
    expect(loadGuidelines(path.join(dir, 'components.json'), warn)).toBeUndefined();
    expect(warnings).toHaveLength(2);
    fs.rmSync(dir, { recursive: true });
  });

  it('drops guidelines of an unknown kind (newer design-system)', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-'));
    const recipe = { ...guidelines.guidelines[0], slug: 'recipes/x', kind: 'recipe' };
    fs.writeFileSync(
      path.join(dir, 'guidelines.json'),
      JSON.stringify({ ...guidelines, guidelines: [...guidelines.guidelines, recipe] }),
    );
    expect(loadGuidelines(path.join(dir, 'components.json'))?.guidelines.map(g => g.slug)).toEqual(
      guidelines.guidelines.map(g => g.slug),
    );
    fs.rmSync(dir, { recursive: true });
  });

  it('returns undefined when guidelines.json is absent (older design-system)', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-'));
    expect(loadGuidelines(path.join(dir, 'components.json'))).toBeUndefined();
    fs.rmSync(dir, { recursive: true });
  });
});

describe('buildInstructions', () => {
  it('puts the rules first and the tool routing after', () => {
    const text = buildInstructions(guidelines.rules);
    expect(text.startsWith('Use DS components')).toBe(true);
    expect(text).toContain('`list_guidelines` / `get_guideline`');
    expect(text).toContain('before composing a screen');
  });
});

describe('list_guidelines', () => {
  it('filters by kind', () => {
    expect(listGuidelines(guidelines, 'pattern').map(g => g.slug)).toEqual([
      'patterns/empty-states',
    ]);
    expect(listGuidelines(guidelines)).toHaveLength(2);
  });

  it('formats slug, title, description and components', () => {
    const text = formatGuidelineList(listGuidelines(guidelines, 'pattern'));
    expect(text).toContain('**patterns/empty-states** — Empty states: Use when');
    expect(text).toContain('Components: Button');
  });
});

describe('get_guideline', () => {
  it('returns full markdown by slug, base name or .md path', () => {
    for (const slug of ['patterns/empty-states', 'empty-states', 'patterns/empty-states.md']) {
      expect(getGuidelineText(guidelines, slug).startsWith('# Empty states')).toBe(true);
    }
  });

  it('accepts relative markdown links, with the #anchor as the section', () => {
    expect(getGuidelineText(guidelines, './empty-states.md').startsWith('# Empty states')).toBe(
      true,
    );
    expect(getGuidelineText(guidelines, '../foundations/spacing.md#rules')).toMatch(
      /^# Spacing — Rules/,
    );
  });

  it('returns one section by id or heading', () => {
    expect(getGuidelineText(guidelines, 'empty-states', 'What your app owns')).toMatch(
      /^# Empty states — What your app owns\n\nCopy text/,
    );
    expect(getGuidelineText(guidelines, 'empty-states', 'rules')).toContain('Center');
  });

  it('lists sections for an unknown section', () => {
    expect(getGuidelineText(guidelines, 'spacing', 'nope')).toContain(
      'Available sections: what-you-use, rules, examples, reference',
    );
  });

  it('lists pattern stories in the overview and serves their code as the stories section', () => {
    const withStories = {
      ...guidelines,
      guidelines: guidelines.guidelines.map(g =>
        g.slug === 'patterns/empty-states'
          ? {
              ...g,
              stories: [
                {
                  name: 'Default',
                  code: 'export const Default = () => <Page />;',
                  description: 'Main.',
                },
                { name: 'NoResults', code: 'x'.repeat(50_000) },
              ],
            }
          : g,
      ),
    };
    expect(getGuidelineText(withStories, 'empty-states')).toContain(
      "Live stories (Storybook `Patterns/Empty states`): Default, NoResults. Full, runnable code: `get_guideline({ slug: 'patterns/empty-states', section: 'stories' })`",
    );
    const first = getGuidelineText(withStories, 'empty-states', 'stories');
    expect(first).toContain(
      '## Default\n\nMain.\n\n```tsx\nexport const Default = () => <Page />;\n```',
    );
    expect(first).toContain("section: 'stories', page: 2");
    expect(getGuidelineText(withStories, 'empty-states', 'stories', 2)).toContain('xxxx');
    for (const page of [1, 2, 3]) {
      expect(
        getGuidelineText(withStories, 'empty-states', 'stories', page).length,
      ).toBeLessThanOrEqual(40_000);
    }
    expect(getGuidelineText(withStories, 'empty-states', 'nope')).toMatch(/related, stories$/);
    expect(getGuidelineText(guidelines, 'empty-states')).not.toContain('Live stories');
  });

  it('paginates a long overview and section (examples carry story code)', () => {
    const examples = `## Examples\n\n\`\`\`tsx story=Default\n${'x\n'.repeat(25_000)}\`\`\``;
    const long = {
      ...guidelines,
      guidelines: guidelines.guidelines.map(g =>
        g.slug === 'patterns/empty-states'
          ? {
              ...g,
              markdown: `# Empty states\n\n${examples}`,
              sections: [{ id: 'examples', heading: 'Examples', markdown: examples }],
            }
          : g,
      ),
    };
    const first = getGuidelineText(long, 'empty-states');
    expect(first).toContain("`{ slug: 'patterns/empty-states', page: 2 }`");
    expect(first.length).toBeLessThanOrEqual(40_000);
    const section = getGuidelineText(long, 'empty-states', 'examples', 2);
    expect(section).toContain('Page 2/');
    expect(section.length).toBeLessThanOrEqual(40_000);
  });

  it('suggests nearest slugs for an unknown slug', () => {
    expect(nearestSlugs(guidelines, 'empty-state')[0]).toBe('patterns/empty-states');
    expect(nearestSlugs(guidelines, 'gap')[0]).toBe('foundations/spacing');
    expect(getGuidelineText(guidelines, 'spacng')).toContain('Did you mean: foundations/spacing');
  });
});

describe('related guidelines', () => {
  const component = (name: string) => getComponent(metadata, name)!;

  it('finds guidelines that reference a component', () => {
    expect(relatedGuidelines(guidelines, component('button')).map(g => g.slug)).toEqual([
      'patterns/empty-states',
    ]);
    expect(formatRelatedGuidelines(relatedGuidelines(guidelines, component('Alert')))).toContain(
      'Related guidelines (read with `get_guideline`): foundations/spacing (Spacing)',
    );
    expect(formatRelatedGuidelines(relatedGuidelines(guidelines, component('Badge')))).toBe('');
  });

  /** The fixture guidelines plus a pattern that lists `components`. */
  const withPattern = (...components: string[]) => ({
    ...guidelines,
    guidelines: [
      ...guidelines.guidelines,
      {
        ...guidelines.guidelines[1]!,
        slug: 'patterns/alert-titles',
        title: 'Alert titles',
        components,
      },
    ],
  });

  it('relates a guideline that lists only a sub-component (any case) to its owner', () => {
    expect(
      relatedGuidelines(withPattern('alerttitle'), component('Alert')).map(g => g.slug),
    ).toEqual(['foundations/spacing', 'patterns/alert-titles']);
  });

  it('lists a guideline that names the owner and its sub-components once', () => {
    const related = relatedGuidelines(
      withPattern('Alert', 'AlertIcon', 'AlertTitle'),
      component('Alert'),
    );
    expect(related.map(g => g.slug)).toEqual(['foundations/spacing', 'patterns/alert-titles']);
  });

  it('get_component of the owner carries them on the overview and keeps section and page', () => {
    const options = { guidelines: withPattern('AlertTitle') };
    const line =
      'Related guidelines (read with `get_guideline`): foundations/spacing (Spacing), patterns/alert-titles (Alert titles)';
    expect(getComponentText(metadata, 'Alert', options)).toContain(line);
    expect(getComponentText(metadata, 'Alert', { ...options, section: 'AlertIcon' })).toContain(
      line,
    );
    expect(getComponentText(metadata, 'Alert', { ...options, section: 'props' })).toMatch(
      /^# Alert — props/,
    );
    expect(getComponentText(metadata, 'Alert', { ...options, page: 2 })).toContain(
      'Page 1/1 (last)',
    );
    expect(getComponentText(metadata, 'Nope', options)).toBeUndefined();
  });

  it('get_component with a sub-component name prints the related guidelines of its owner', () => {
    const text = getComponentText(metadata, 'alerttitle', {
      guidelines: withPattern('AlertTitle'),
      source: 'Source: test',
    });
    expect(text).toContain('# Alert › AlertTitle');
    expect(text).toContain(
      'Related guidelines (read with `get_guideline`): foundations/spacing (Spacing), patterns/alert-titles (Alert titles)',
    );
    expect(text?.endsWith('_Source: test_')).toBe(true);
  });
});
