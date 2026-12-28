import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { describe, expect, it } from '@rstest/core';
import type { DesignSystemMetadata } from '@wallarm-org/mcp-core';

import { contrastText } from '../tools/check-contrast';
import { formatPropsTable, formatType, paginate } from '../tools/format';
import {
  exampleEntries,
  findSubComponentOwner,
  formatComponent,
  getComponent,
} from '../tools/get-component';
import { getExampleText } from '../tools/get-example';
import { getGuaranteesText } from '../tools/get-guarantees';
import { formatTokenCategory, getTokenCategory } from '../tools/get-token-category';
import {
  ALIASES,
  formatSearchResults,
  searchComponents,
  searchExamples,
  words,
} from '../tools/search-component';
import { formatIconResults, ICON_ALIASES, searchIcons } from '../tools/search-icon';
import { searchTokens, tokenUtilities } from '../tools/search-token';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_PATH = path.join(__dirname, 'fixtures/components.json');
const metadata: DesignSystemMetadata = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf-8'));

describe('searchComponents', () => {
  it('finds exact match by name', () => {
    const results = searchComponents(metadata, 'Button');
    expect(results.at(0)?.name).toBe('Button');
    expect(results.at(0)?.score).toBe(100);
  });

  it('finds partial match by name', () => {
    const results = searchComponents(metadata, 'But');
    expect(results.at(0)?.name).toBe('Button');
    expect(results.at(0)?.score).toBe(80);
  });

  it('finds by description keyword', () => {
    const results = searchComponents(metadata, 'messages');
    expect(results.some(r => r.name === 'Alert')).toBe(true);
  });

  it('finds by prop name', () => {
    const results = searchComponents(metadata, 'loading');
    expect(results.some(r => r.name === 'Button')).toBe(true);
  });

  it('finds by variant option', () => {
    const results = searchComponents(metadata, 'destructive');
    expect(results.length).toBeGreaterThan(0);
  });

  it('returns empty for no match', () => {
    const results = searchComponents(metadata, 'zzz_nonexistent_zzz');
    expect(results).toEqual([]);
  });

  it('is case-insensitive', () => {
    const results = searchComponents(metadata, 'button');
    expect(results.at(0)?.name).toBe('Button');
  });

  it('does not match prop types', () => {
    // `minWidth: number` on Alert; "number" appears nowhere but in prop types.
    expect(searchComponents(metadata, 'number')).toEqual([]);
  });

  it('matches multi-word queries by words', () => {
    expect(searchComponents(metadata, 'full width').at(0)?.name).toBe('Button');
  });

  it('resolves aliases', () => {
    const fixture = {
      ...metadata,
      components: [...metadata.components, { ...metadata.components[0]!, name: 'Dialog' }],
    };
    expect(searchComponents(fixture, 'modal').at(0)?.name).toBe('Dialog');
    expect(searchComponents(fixture, 'confirmation modal').at(0)?.name).toBe('Dialog');
  });
});

describe('weak matches', () => {
  it('drops a description hit that covers only part of the query', () => {
    // "messages" is in Alert's description; "dark" is nowhere.
    expect(searchComponents(metadata, 'messages')).not.toEqual([]);
    expect(searchComponents(metadata, 'dark messages')).toEqual([]);
  });

  it('keeps only results within half of the best score', () => {
    const results = searchComponents(metadata, 'button');
    const best = results[0]?.score ?? 0;
    expect(results.every(r => r.score >= best / 2)).toBe(true);
    expect(results.map(r => r.name)).not.toContain('Alert');
  });

  it('scores an alias by the share of the query it explains', () => {
    const fixture = {
      ...metadata,
      components: [...metadata.components, { ...metadata.components[0]!, name: 'Dialog' }],
    };
    expect(searchComponents(fixture, 'modal')[0]?.score).toBe(90);
    expect(searchComponents(fixture, 'modal tabs')[0]).toMatchObject({ name: 'Dialog', score: 45 });
  });
});

describe('searchExamples', () => {
  it('finds a story by its name across components', () => {
    expect(searchExamples(metadata, 'full width')).toEqual([
      { component: 'Button', key: 'FullWidth' },
    ]);
  });

  it('needs a word in the component or story name', () => {
    // "close button" is in Alert's story name; "messages" only in its component description.
    expect(searchExamples(metadata, 'close button')[0]).toMatchObject({
      component: 'Alert',
      key: 'WithCloseButton',
    });
    expect(searchExamples(metadata, 'messages')).toEqual([]);
  });

  it('lists matching examples as get_example arguments', () => {
    const text = formatSearchResults(metadata, 'full width');
    expect(text).toContain('**Button**');
    expect(text).toContain(
      "## Matching examples\n\n- `{ component: 'Button', example: 'FullWidth' }`",
    );
  });

  it('points elsewhere when nothing matches', () => {
    const text = formatSearchResults(metadata, 'zzz_nonexistent_zzz');
    expect(text).toContain('No components found');
    expect(text).toContain('`list_guidelines`');
    expect(text).not.toContain('Matching examples');
  });
});

describe('searchIcons', () => {
  const withIcons: DesignSystemMetadata = {
    ...metadata,
    icons: [
      { name: 'Trash', category: 'General' },
      { name: 'Trash2', category: 'General' },
      { name: 'ArrowUpRight', category: 'Arrows & Navigation' },
      { name: 'CircleArrowOutUpRight', category: 'Arrows & Navigation' },
      { name: 'Shield', category: 'Shield & Security' },
      { name: 'X', category: 'General' },
    ],
  };
  const names = (q: string) => searchIcons(withIcons, q).map(i => i.name);

  it('matches the exact name, ignoring a trailing "icon"', () => {
    expect(names('trash icon')[0]).toBe('Trash');
    expect(names('x')).toEqual(['X']);
  });

  it('resolves actions through aliases', () => {
    expect(names('delete')).toEqual(['Trash', 'Trash2']);
    expect(names('close')).toEqual(['X']);
  });

  it('needs every query word in the name, shortest name first', () => {
    expect(names('arrow up right')).toEqual(['ArrowUpRight', 'CircleArrowOutUpRight']);
  });

  it('lets an alias complete a direct hit, never stand alone', () => {
    const icons = [
      { name: 'Plus', category: 'General' },
      { name: 'UserPlus', category: 'Users' },
      { name: 'X', category: 'General' },
      { name: 'ListX', category: 'Lists' },
    ];
    const m = { ...metadata, icons };
    expect(searchIcons(m, 'add user').map(i => i.name)).toEqual(['UserPlus', 'Plus']);
    expect(searchIcons(m, 'close').map(i => i.name)).toEqual(['X']);
  });

  it('every alias key survives normalization (no stop words)', () => {
    for (const key of [...Object.keys(ICON_ALIASES), ...Object.keys(ALIASES)]) {
      expect(words(key), key).toHaveLength(key.split(' ').length);
    }
  });

  it('falls back to the category', () => {
    expect(names('security')).toEqual(['Shield']);
  });

  it('formats the import and a miss', () => {
    expect(formatIconResults(withIcons, 'delete')).toContain(
      "import { Trash } from '@wallarm-org/design-system/icons'",
    );
    expect(formatIconResults(withIcons, 'zzz')).toContain('No icons found');
  });

  it('says so when the design system ships no icon list', () => {
    expect(formatIconResults(metadata, 'trash')).toContain('Icons are not available');
  });
});

describe('getComponent', () => {
  it('finds by exact name', () => {
    const result = getComponent(metadata, 'Button');
    expect(result).toBeDefined();
    expect(result!.name).toBe('Button');
  });

  it('finds case-insensitively', () => {
    const result = getComponent(metadata, 'alert');
    expect(result).toBeDefined();
    expect(result!.name).toBe('Alert');
  });

  it('returns undefined for unknown', () => {
    expect(getComponent(metadata, 'Unknown')).toBeUndefined();
  });
});

describe('formatComponent', () => {
  it('overview has import, props, variants and example names but no code', () => {
    const text = formatComponent(getComponent(metadata, 'Button')!);

    expect(text).toContain('# Button');
    expect(text).toContain("import { Button } from '@wallarm-org/design-system/Button'");
    expect(text).toContain('## Props');
    expect(text).toContain('## Variants');
    expect(text).toContain('## Examples (2)');
    expect(text).toContain('`Basic`');
    expect(text).not.toContain('```tsx');
    expect(text).toContain("section `'props'`");
  });

  it('lists sub-component names in the overview and details on request', () => {
    const alert = getComponent(metadata, 'Alert')!;
    expect(formatComponent(alert)).toContain('AlertIcon, AlertClose, AlertTitle');

    const icon = formatComponent(alert, { section: 'alerticon' });
    expect(icon).toContain('# Alert › AlertIcon');
    expect(icon).toContain('| `color` |');
    expect(formatComponent(alert, { section: 'subcomponents' })).toContain('### AlertClose');
  });

  it('returns all example code for section examples', () => {
    const text = formatComponent(getComponent(metadata, 'Button')!, { section: 'examples' });
    expect(text).toContain('### Basic');
    expect(text).toContain('```tsx');
    expect(text).toContain('<Button');
  });

  it('lists available sections for an unknown one', () => {
    const text = formatComponent(getComponent(metadata, 'Alert')!, { section: 'nope' });
    expect(text).toContain('Section "nope" not found');
    expect(text).toContain('AlertIcon');
  });

  it('appends the source line', () => {
    const text = formatComponent(getComponent(metadata, 'Badge')!, { source: 'Source: bundled' });
    expect(text.endsWith('_Source: bundled_')).toBe(true);
  });

  it('serves usage docs as docs/<Name>', () => {
    const c = {
      ...getComponent(metadata, 'Badge')!,
      docs: [{ name: 'Guide', markdown: '# Guide' }],
    };
    expect(formatComponent(c)).toContain('`docs/Guide`');
    expect(formatComponent(c, { section: 'docs/guide' })).toContain('# Guide');
  });

  describe('component guide', () => {
    const button = getComponent(metadata, 'Button')!;
    const c = {
      ...button,
      examples: [...button.examples, { name: 'Featured', code: '<Button />' }],
      guide: {
        examples: ['Featured'],
        markdown:
          "## About\n\nAbout text.\n\n## Best practices\n\n- Do: Use it.\n- Don't: Misuse it.\n\n## Accessibility\n\nPress `Enter`.",
        sections: [
          { id: 'about', heading: 'About', markdown: 'About text.' },
          {
            id: 'best-practices',
            heading: 'Best practices',
            markdown: "- Do: Use it.\n- Don't: Misuse it.",
          },
          { id: 'accessibility', heading: 'Accessibility', markdown: 'Press `Enter`.' },
        ],
      },
    };

    it('inlines best practices in the overview and points to the other sections', () => {
      const text = formatComponent(c);
      expect(text).toContain("## Best practices\n\n- Do: Use it.\n- Don't: Misuse it.");
      expect(text).toContain('`guide/about`, `guide/accessibility`');
      expect(text).not.toContain('`guide/best-practices`');
    });

    it('serves the whole guide and one section', () => {
      expect(formatComponent(c, { section: 'guide' })).toContain('# Button — guide\n\n## About');
      expect(formatComponent(c, { section: 'guide/Accessibility' })).toContain(
        '# Button — Accessibility\n\nPress `Enter`.',
      );
      expect(formatComponent(c, { section: 'guide/nope' })).toContain('guide/about');
    });

    it('lists the lead story, then the featured examples', () => {
      expect(exampleEntries(c).map(e => e.key)).toEqual([
        button.examples[0]!.name,
        'Featured',
        ...button.examples.slice(1).map(e => e.name),
      ]);
      expect(exampleEntries(button)[0]?.key).toBe(button.examples[0]!.name);
    });

    it("inlines only the list of best practices; a Do / Don't pair stays in its section", () => {
      const pair = '### Name the thing\n\n**Do:** Specific.\n\n```tsx\n<Button />\n```';
      const withPair = {
        ...c,
        guide: {
          ...c.guide,
          sections: c.guide.sections.map(s =>
            s.id === 'best-practices' ? { ...s, markdown: `${s.markdown}\n\n${pair}` } : s,
          ),
        },
      };
      const text = formatComponent(withPair);
      expect(text).not.toContain('```tsx');
      expect(text).toContain("Do / Don't pairs with paste-ready code: `guide/best-practices`.");
      expect(formatComponent(c)).not.toContain('paste-ready');
    });

    it('stays as before without a guide', () => {
      expect(formatComponent(button)).not.toContain('## Guide');
    });
  });
});

describe('formatType / formatPropsTable', () => {
  it('drops undefined and collapses long unions', () => {
    expect(formatType("'a' | 'b' | undefined")).toBe("'a' | 'b'");
    expect(formatType('1 | 2 | 3 | 4', 2)).toBe('1 | 2 | …(+2)');
    expect(formatType('{ a: 1 | 2 } | (() => void)', 1)).toBe('{ a: 1 | 2 } | …(+1)');
  });

  it('omits columns no prop fills and escapes pipes', () => {
    const table = formatPropsTable([{ name: 'size', type: "'s' | 'm'", required: false }]);
    expect(table.split('\n')[0]).toBe('| Prop | Type |');
    expect(table).toContain("`'s' \\| 'm'`");
  });
});

describe('paginate', () => {
  const text = Array.from({ length: 6 }, (_, i) => `## S${i}\n${'x'.repeat(900)}`).join('\n');
  const next = (p: number) => `{ page: ${p} }`;

  it('splits at headings and points at the next page', () => {
    const first = paginate(text, 1, next, 3000);
    expect(first).toContain('Page 1/');
    expect(first).toContain('{ page: 2 }');
    expect(first.length).toBeLessThanOrEqual(3000);
  });

  it('marks the last page', () => {
    expect(paginate(text, 99, next, 3000)).toContain('(last)');
  });

  it('leaves short text untouched', () => {
    expect(paginate('short', 1, next)).toBe('short');
  });
});

describe('findSubComponentOwner', () => {
  it('finds the parent of a sub-component, case-insensitively', () => {
    const owner = findSubComponentOwner(metadata, 'alerttitle');
    expect(owner?.component.name).toBe('Alert');
    expect(owner?.sub.name).toBe('AlertTitle');
    expect(formatComponent(owner!.component, { section: owner!.sub.name })).toContain(
      '# Alert › AlertTitle',
    );
    expect(findSubComponentOwner(metadata, 'Nope')).toBeUndefined();
  });
});

describe('variants section', () => {
  it('lists variant options with the props', () => {
    const text = formatComponent(getComponent(metadata, 'Button')!, { section: 'variants' });
    expect(text).toContain('## Variants');
    expect(text).toContain('- **size**: `small`, `medium`, `large` (default: `large`)');
  });
});

describe('getExampleText', () => {
  const button = getComponent(metadata, 'Button')!;

  it('returns one example by name, case-insensitively', () => {
    const text = getExampleText(button, 'fullwidth');
    expect(text).toContain('### FullWidth');
    expect(text).toContain('```tsx');
    expect(text).not.toContain('### Basic');
  });

  it('matches a near miss and says so', () => {
    const text = getExampleText(button, 'Basci');
    expect(text).toContain('### Basic');
    expect(text.startsWith('Closest match for "Basci": `Basic`.')).toBe(true);
  });

  it('does not fuzzy-match short queries', () => {
    expect(getExampleText(button, 'xl')).toContain('not found');
  });

  it('lists names on a miss', () => {
    const text = getExampleText(button, 'Something else');
    expect(text).toContain('not found');
    expect(text).toContain('`Basic`, `FullWidth`');
  });

  it('qualifies duplicate story names with the story file', () => {
    const c = {
      ...button,
      examples: [
        { name: 'Default', code: '<A />', storyTitle: 'X/AreaChart' },
        { name: 'Default', code: '<B />', storyTitle: 'X/PieChart' },
      ],
    };
    expect(exampleEntries(c).map(e => e.key)).toEqual(['AreaChart/Default', 'PieChart/Default']);
    expect(getExampleText(c, 'default')).toContain('matches several');
    expect(getExampleText(c, 'PieChart/Default')).toContain('<B />');
  });
});

describe('searchTokens', () => {
  it('finds exact match by name', () => {
    const results = searchTokens(metadata, '--color-slate-50');
    expect(results.at(0)?.name).toBe('--color-slate-50');
    expect(results.at(0)?.score).toBe(100);
  });

  it('finds by name without -- prefix', () => {
    const results = searchTokens(metadata, 'color-slate-50');
    expect(results.at(0)?.name).toBe('--color-slate-50');
    expect(results.at(0)?.score).toBe(100);
  });

  it('finds partial match by name', () => {
    const results = searchTokens(metadata, 'slate');
    expect(results.some(r => r.name.includes('slate'))).toBe(true);
    expect(results.at(0)?.score).toBe(60);
  });

  it('finds by value', () => {
    const results = searchTokens(metadata, '#ff6633');
    expect(results.at(0)?.name).toBe('--color-w-orange-500');
    expect(results.at(0)?.score).toBe(50);
  });

  it('finds by category name', () => {
    const results = searchTokens(metadata, 'spacing');
    expect(results.every(r => r.category === 'spacing')).toBe(true);
    expect(results.length).toBe(3);
  });

  it('finds a token by several words in any order', () => {
    for (const query of ['slate 50', '50 slate', 'color slate 50']) {
      expect(searchTokens(metadata, query).at(0)?.name, query).toBe('--color-slate-50');
    }
    // "primary" is only the category here: found, but below a match on the name's own words.
    expect(searchTokens(metadata, 'orange primary').at(0)?.name).toBe('--color-w-orange-500');
    expect(searchTokens(metadata, 'orange primary').at(0)?.score).toBe(25);
    expect(searchTokens(metadata, 'slate nonexistent')).toEqual([]);
  });

  it('returns empty for no match', () => {
    const results = searchTokens(metadata, 'zzz_nonexistent_zzz');
    expect(results).toEqual([]);
  });

  it('is case-insensitive', () => {
    const results = searchTokens(metadata, '--COLOR-SLATE-50');
    expect(results.at(0)?.name).toBe('--color-slate-50');
  });
});

describe('tokenUtilities', () => {
  it('derives Tailwind classes from token names', () => {
    expect(tokenUtilities('--color-text-primary')).toEqual(['text-text-primary']);
    expect(tokenUtilities('--color-bg-surface-2')).toEqual(['bg-bg-surface-2']);
    expect(tokenUtilities('--color-states-primary-hover')).toEqual(['bg-states-primary-hover']);
    expect(tokenUtilities('--color-focus-brand')).toEqual(['ring-focus-brand']);
    expect(tokenUtilities('--color-slate-500')).toEqual([
      'bg-slate-500',
      'text-slate-500',
      'border-slate-500',
    ]);
    expect(tokenUtilities('--spacing-8')).toContain('gap-8');
    expect(tokenUtilities('--radius-full')).toEqual(['rounded-full']);
    expect(tokenUtilities('--font-weight-medium')).toEqual(['font-medium']);
    expect(tokenUtilities('--text-sm--line-height')).toEqual([]);
    expect(tokenUtilities('--spacing')).toEqual([]);
  });

  it('finds tokens by utility class', () => {
    expect(searchTokens(metadata, 'p-4').at(0)?.name).toBe('--spacing-4');
  });
});

describe('getTokenCategory', () => {
  it('finds by exact name', () => {
    const result = getTokenCategory(metadata, 'spacing');
    expect(result).toBeDefined();
    expect(result!.name).toBe('spacing');
  });

  it('finds case-insensitively', () => {
    const result = getTokenCategory(metadata, 'COLORS-PRIMARY');
    expect(result).toBeDefined();
    expect(result!.name).toBe('colors-primary');
  });

  it('returns undefined for unknown', () => {
    expect(getTokenCategory(metadata, 'unknown')).toBeUndefined();
  });
});

describe('formatTokenCategory', () => {
  it('formats category as markdown', () => {
    const category = getTokenCategory(metadata, 'spacing')!;
    const text = formatTokenCategory(category);

    expect(text).toContain('# spacing');
    expect(text).toContain('Spacing scale values');
    expect(text).toContain('Total: 3 tokens');
    expect(text).toContain('| Token | Value | Utility |');
    expect(text).toContain('`gap-4`');
    expect(text).toContain('`--spacing-4`');
    expect(text).toContain('`4px`');
  });

  it('formats category without description', () => {
    const category = { name: 'test', tokens: [{ name: '--test', value: '1px' }] };
    const text = formatTokenCategory(category);

    expect(text).toContain('# test');
    expect(text).toContain('Total: 1 tokens');
    expect(text).not.toContain('\n\n\n');
  });
});

describe('check_contrast', () => {
  it('reads tokens, utilities and hex', () => {
    expect(contrastText(metadata, 'text-text-primary', 'bg-bg-surface-2')).toMatch(
      /^1\d\.\d+:1 \(light\)/,
    );
    expect(contrastText(metadata, '#777777', '#ffffff')).toContain('4.48:1');
    expect(contrastText(metadata, '#777777', '#ffffff')).toContain('fails AA for text (4.5)');
    expect(contrastText(metadata, '#000', '#fff')).toBe('21.00:1 (light) passes AA for text (4.5)');
    const warning = contrastText(metadata, 'text-text-warning', 'bg-bg-surface-2');
    for (const name of ['--color-text-warning', 'text-warning', 'var(--color-text-warning)']) {
      expect(contrastText(metadata, name, 'white')).toBe(warning);
    }
  });

  it('takes the dark values of a theme', () => {
    const dark = contrastText(metadata, 'text-text-warning', 'bg-bg-surface-2', 'dark');
    // #ffd230 on #141829
    expect(dark).toBe('12.17:1 (dark) passes AA for text (4.5)');
  });

  it('puts a half-transparent background on the surface first', () => {
    // 12% of #ff6633 on white is #ffede7.
    expect(contrastText(metadata, '#000000', 'bg-states-brand-active')).toBe(
      contrastText(metadata, '#000000', '#ffede7'),
    );
    // A half-transparent text is seen through, too.
    expect(contrastText(metadata, '#00000080', '#ffffff')).toBe(
      contrastText(metadata, '#7f7f7f', '#ffffff'),
    );
  });

  it('an unknown token gets the closest ones', () => {
    expect(contrastText(metadata, 'nope', '#fff')).toMatch(/^Token "nope" not found\. Closest: /);
    expect(contrastText(metadata, '#fff', 'text-text-warnin')).toContain('`--color-text-warning`');
    // A font size is no color.
    expect(contrastText(metadata, '--spacing-4', '#fff')).toContain('not found');
  });
});

describe('get_component_guarantees', () => {
  it('lists what the tests of a component check', () => {
    const text = getGuaranteesText(metadata, undefined, 'Popover');
    expect(text).toContain('- Should close popover via Escape key');
    expect(getGuaranteesText(metadata, undefined, 'PopoverContent')).toBe(text);
  });

  it('says when there are none, and nothing for an unknown name', () => {
    expect(getGuaranteesText(metadata, undefined, 'Badge')).toContain('lists no guarantees');
    expect(getGuaranteesText(metadata, undefined, 'tokenInput')).toBeUndefined();
  });
});
