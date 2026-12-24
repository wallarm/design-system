import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { describe, expect, it } from '@rstest/core';
import { designSystemMetadataSchema, guidelinesMetadataSchema } from '@wallarm-org/mcp-core';

import { behaviorsIndex, loadBehaviors } from '../behaviors';
import { getBehaviorsGuideText } from '../tools/behaviors-guide';
import { checkComponentText } from '../tools/check-component';
import { paginate, RESPONSE_LIMIT } from '../tools/format';
import { getBehaviorText } from '../tools/get-behavior';
import {
  componentSections,
  exampleEntries,
  findSubComponentOwner,
  formatComponent,
  getComponent,
} from '../tools/get-component';
import { getExampleText } from '../tools/get-example';
import { getGuaranteesText } from '../tools/get-guarantees';
import { getPrimitiveText, PRIMITIVE_SECTIONS } from '../tools/get-primitive';
import { getRecipeText } from '../tools/get-recipe';
import { formatTokenCategory } from '../tools/get-token-category';
import { getGuidelineText } from '../tools/guidelines';
import { ALIASES, searchComponents, searchExamples } from '../tools/search-component';
import { ICON_ALIASES, searchIcons } from '../tools/search-icon';
import { searchPrimitives } from '../tools/search-primitive';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REAL_METADATA = path.resolve(
  __dirname,
  '../../../design-system/dist/metadata/components.json',
);

/** Every page of a paginated response (pages are announced as `Page i/N`). */
const allPages = (render: (page: number) => string): string[] => {
  const first = render(1);
  const total = Number(first.match(/Page \d+\/(\d+)/)?.[1] ?? 1);
  return [first, ...Array.from({ length: total - 1 }, (_, i) => render(i + 2))];
};

// Runs against the built design system (`pnpm --filter @wallarm-org/design-system build`).
// skipIf still runs the describe body at collection, so the read itself must be guarded:
// CI's quality job runs tests before any package is built.
const hasRealMetadata = fs.existsSync(REAL_METADATA);

describe.skipIf(!hasRealMetadata)('response budget (real metadata)', () => {
  const metadata = designSystemMetadataSchema.parse(
    hasRealMetadata
      ? JSON.parse(fs.readFileSync(REAL_METADATA, 'utf-8'))
      : { version: '0.0.0', generatedAt: '', components: [], tokens: [] },
  );
  const source = 'Source: installed @wallarm-org/design-system v0.0.0';

  it.each(metadata.components.map(c => [c.name, c] as const))(
    '%s: every get_component mode and example stays under the limit',
    (_, component) => {
      for (const section of [undefined, ...componentSections(component)]) {
        for (const text of allPages(page =>
          formatComponent(component, { section, page, source, related: '' }),
        )) {
          expect(text.length, `section ${section ?? '(overview)'}`).toBeLessThanOrEqual(
            RESPONSE_LIMIT,
          );
        }
      }
      for (const { key } of exampleEntries(component)) {
        for (const text of allPages(page => getExampleText(component, key, page))) {
          expect(text.length).toBeLessThanOrEqual(RESPONSE_LIMIT);
          expect(text).toContain('```tsx');
        }
      }
    },
  );

  it('keeps Table and Chart overviews on one page', () => {
    for (const name of ['Table', 'Chart']) {
      const c = metadata.components.find(x => x.name === name);
      if (!c) throw new Error(`${name} is missing from the metadata`);
      expect(formatComponent(c, {})).not.toContain('Page 1/');
    }
  });

  it('every list of guarantees and every composition stays under the limit', () => {
    for (const c of metadata.components) {
      for (const text of allPages(
        page => getGuaranteesText(metadata, undefined, c.name, page) ?? '',
      )) {
        expect(text.length).toBeLessThanOrEqual(RESPONSE_LIMIT);
      }
    }
    const compositions = { name: 'compositions', examples: metadata.compositions ?? [] };
    expect(compositions.examples.length).toBeGreaterThan(0);
    for (const { name } of compositions.examples) {
      for (const text of allPages(page => getExampleText(compositions, name, page))) {
        expect(text.length).toBeLessThanOrEqual(RESPONSE_LIMIT);
      }
    }
  });

  it('every token category stays under the limit', () => {
    for (const category of metadata.tokens) {
      for (const text of allPages(page =>
        paginate(formatTokenCategory(category), page, next => String(next)),
      )) {
        expect(text.length).toBeLessThanOrEqual(RESPONSE_LIMIT);
      }
    }
  });

  it('every guideline and its stories section stay under the limit', () => {
    const guidelinesPath = path.join(path.dirname(REAL_METADATA), 'guidelines.json');
    if (!fs.existsSync(guidelinesPath)) return;
    const guidelines = guidelinesMetadataSchema.parse(
      JSON.parse(fs.readFileSync(guidelinesPath, 'utf-8')),
    );
    for (const g of guidelines.guidelines) {
      expect(getGuidelineText(guidelines, g.slug).length).toBeLessThanOrEqual(RESPONSE_LIMIT);
      if (!g.stories?.length) continue;
      for (const text of allPages(page => getGuidelineText(guidelines, g.slug, 'stories', page))) {
        expect(text.length).toBeLessThanOrEqual(RESPONSE_LIMIT);
      }
    }
  });

  it('every component a guideline lists resolves through get_component', () => {
    const guidelinesPath = path.join(path.dirname(REAL_METADATA), 'guidelines.json');
    if (!fs.existsSync(guidelinesPath)) return;
    const { guidelines } = guidelinesMetadataSchema.parse(
      JSON.parse(fs.readFileSync(guidelinesPath, 'utf-8')),
    );
    const missing = guidelines.flatMap(g =>
      g.components
        .filter(n => /^[A-Z]/.test(n))
        .filter(n => !getComponent(metadata, n) && !findSubComponentOwner(metadata, n))
        .map(n => `${g.slug}: ${n}`),
    );
    expect(missing).toEqual([]);
  });

  it.each(['bulk delete', 'bulk actions', 'row selection'])('"%s" finds Table first', query => {
    expect(searchComponents(metadata, query)[0]?.name).toBe('Table');
  });

  it('"action bar" finds ActionBar first', () => {
    expect(searchComponents(metadata, 'action bar')[0]?.name).toBe('ActionBar');
  });

  it('"sidebar" finds the shells, never the internal NavPanel', () => {
    const names = searchComponents(metadata, 'sidebar').map(c => c.name);
    expect(names).toEqual(expect.arrayContaining(['RemoteShell', 'NavRail', 'AppShell']));
    expect(metadata.components.map(c => c.name)).not.toContain('NavPanel');
  });

  it('a spaced component name ("notification center") finds that component first', () => {
    expect(searchComponents(metadata, 'notification center')[0]?.name).toBe('NotificationCenter');
  });

  it('every search alias points at a real component', () => {
    const names = new Set(metadata.components.map(c => c.name));
    const missing = Object.values(ALIASES)
      .flat()
      .filter(n => !names.has(n));
    expect(missing).toEqual([]);
  });

  it('every icon alias points at a real icon', () => {
    const names = new Set((metadata.icons ?? []).map(i => i.name));
    expect(names.size).toBeGreaterThan(0);
    const missing = Object.values(ICON_ALIASES)
      .flat()
      .filter(n => !names.has(n));
    expect(missing).toEqual([]);
  });

  it('drops weak matches and finds patterns as examples', () => {
    expect(searchComponents(metadata, 'dark mode')).toEqual([]);
    expect(searchComponents(metadata, 'button').map(c => c.name)).toEqual([
      'Button',
      'SplitButton',
      'ToggleButton',
    ]);
    expect(searchExamples(metadata, 'row selection')[0]).toMatchObject({
      component: 'Table',
      key: 'RowSelection',
    });
    expect(searchExamples(metadata, 'modal')[0]?.component).toBe('Dialog');
    expect(searchExamples(metadata, 'table with bulk actions')[0]).toMatchObject({
      component: 'Selection',
      key: 'BulkActions',
    });
  });

  it('finds icons by action and by glyph', () => {
    const first = (q: string) => searchIcons(metadata, q)[0]?.name;
    expect(first('delete')).toBe('Trash');
    expect(first('arrow up right')).toBe('ArrowUpRight');
    expect(first('add user')).toBe('UserPlus');
    expect(first('sign out')).toBe('LogOut');
    expect(first('trash-2')).toBe('Trash2');
    expect(searchIcons(metadata, 'close').map(i => i.name)).not.toContain('ListX');
  });

  it('a sub-component name finds its owner; plurals and named components rank right', () => {
    expect(searchComponents(metadata, 'TableEmptyState')[0]?.name).toBe('Table');
    expect(searchComponents(metadata, 'Metric')[0]?.name).toBe('Metric');
    expect(searchComponents(metadata, 'statusLabels')[0]?.name).toBe('Stepper');
    expect(searchComponents(metadata, 'isLoadingPrevious')[0]?.name).toBe('Table');
    expect(searchComponents(metadata, 'fieldGroups').map(c => c.name)).toContain('FilterInput');
    expect(searchComponents(metadata, 'checkboxes')[0]?.name).toBe('Checkbox');
    expect(searchComponents(metadata, 'switches')[0]?.name).toBe('Switch');
    expect(searchExamples(metadata, 'dialog')[0]?.component).toBe('Dialog');
    expect(
      searchExamples(metadata, 'button')
        .slice(0, 5)
        .every(e => e.component === 'Button'),
    ).toBe(true);
  });
});

const REAL_BEHAVIORS = path.resolve(__dirname, '../../../behaviors/dist/metadata/behaviors.json');
const noComponents = { version: '0.0.0', generatedAt: '', components: [], tokens: [] };
const hasRealBehaviors = fs.existsSync(REAL_BEHAVIORS);

// Runs against the built behaviors package (`pnpm --filter @wallarm-org/behaviors build`).
describe.skipIf(!hasRealBehaviors)('response budget (real behaviors metadata)', () => {
  const under = (render: (page: number) => string) => {
    for (const text of allPages(render)) expect(text.length).toBeLessThanOrEqual(RESPONSE_LIMIT);
  };

  it('every primitive, section, schema, guide and skill page stays under the limit', async () => {
    const loaded = await loadBehaviors(['node', '--behaviors-path', REAL_BEHAVIORS]);
    expect(loaded).not.toBeNull();
    if (!loaded) return;
    const { metadata, skill } = loaded;
    expect(skill.map(s => s.topic)).toContain('skill/create-component');
    for (const p of metadata.primitives) {
      for (const section of [undefined, ...PRIMITIVE_SECTIONS]) {
        under(page => getPrimitiveText(metadata, p.name, section, page));
      }
    }
    for (const p of metadata.primitives) {
      under(page => getGuaranteesText(noComponents, metadata, p.name, page) ?? '');
    }
    for (const b of metadata.behaviors) under(page => getBehaviorText(metadata, b.name, page));
    for (const name of ['list-data', 'menu-data']) {
      under(page => getPrimitiveText(metadata, name, 'schema', page));
      expect(getPrimitiveText(metadata, name, 'schema')).not.toContain('Page 1/');
    }
    under(() => getBehaviorsGuideText(metadata.guides, skill));
    for (const g of [...metadata.guides, ...skill]) {
      under(page => getBehaviorsGuideText(metadata.guides, skill, g.topic, page));
    }
    expect(searchPrimitives(metadata, 'tab list')[0]?.name).toBe('tabs');
    expect(behaviorsIndex(loaded).length).toBeLessThanOrEqual(RESPONSE_LIMIT);
  });
});

describe.skipIf(!hasRealMetadata)('response budget (real recipes)', () => {
  it('get_recipe and check_component stay under the limit', () => {
    const { recipes = [] } = hasRealMetadata
      ? designSystemMetadataSchema.parse(JSON.parse(fs.readFileSync(REAL_METADATA, 'utf-8')))
      : {};
    expect(recipes.length).toBeGreaterThan(0);
    expect(getRecipeText(recipes).length).toBeLessThanOrEqual(RESPONSE_LIMIT);
    for (const r of recipes) {
      expect(getRecipeText(recipes, r.name).length).toBeLessThanOrEqual(RESPONSE_LIMIT);
    }
    for (const repo of ['consumer', 'design-system'] as const) {
      expect(
        checkComponentText('src/components/Rating/Rating.tsx', repo).length,
      ).toBeLessThanOrEqual(RESPONSE_LIMIT);
    }
  });
});
