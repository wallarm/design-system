import type { ComponentMetadata, DesignSystemMetadata } from '@wallarm-org/mcp-core';

import { oneLine } from './format';
import { call, exampleEntries } from './get-component';

interface SearchResult {
  name: string;
  description?: string;
  importPath: string;
  score: number;
}

const CHARTS = [
  'LineChart',
  'AreaChart',
  'BarChart',
  'ColumnChart',
  'PieChart',
  'BarList',
  'Metric',
  'Funnel',
  'HorizontalBarStack',
  'Chart',
];

/**
 * Words people type for a UI concept → the DS components that implement it. Keys are normalized
 * phrases (see `words`); every target must be a real component (checked by tests).
 */
export const ALIASES: Record<string, string[]> = {
  markdown: ['Prose'],
  'rich text': ['Prose'],
  article: ['Prose'],
  'show more': ['Spoiler'],
  'read more': ['Spoiler'],
  truncate: ['Spoiler'],
  expand: ['Spoiler'],
  modal: ['Dialog'],
  popup: ['Dialog', 'Popover'],
  confirm: ['Dialog'],
  confirmation: ['Dialog'],
  sidebar: ['RemoteShell', 'NavRail', 'AppShell', 'Drawer'],
  'side panel': ['Drawer'],
  sheet: ['Drawer'],
  flyout: ['Drawer', 'Popover'],
  navigation: ['NavRail', 'RemoteShell', 'TopHeader', 'Breadcrumbs'],
  nav: ['NavRail', 'RemoteShell'],
  header: ['TopHeader', 'Heading'],
  layout: ['Page', 'AppShell', 'Stack', 'Flex'],
  toast: ['Toast'],
  snackbar: ['Toast'],
  notification: ['Toast', 'Alert', 'Banner', 'NotificationCenter'],
  callout: ['Alert', 'Banner'],
  dropdown: ['Select', 'DropdownMenu'],
  combobox: ['Select'],
  autocomplete: ['Select'],
  'context menu': ['DropdownMenu'],
  menu: ['DropdownMenu'],
  'empty state': ['EmptyState'],
  'no data': ['EmptyState'],
  'date picker': ['DateInput', 'DateRangeInput', 'Calendar'],
  datepicker: ['DateInput', 'DateRangeInput', 'Calendar'],
  'date range': ['DateRangeInput'],
  'time picker': ['TimeInput'],
  grid: ['Table'],
  bulk: ['Table'],
  'bulk bar': ['ActionBar', 'Selection', 'Table'],
  'action bar': ['Table'],
  'row selection': ['Table'],
  'data table': ['Table'],
  datagrid: ['Table'],
  chart: CHARTS,
  graph: CHARTS,
  spinner: ['Loader'],
  loading: ['Loader', 'Skeleton'],
  toggle: ['Switch', 'ToggleButton', 'ToggleGroup'],
  'button group': ['ToggleGroup'],
  'toggle group': ['ToggleGroup'],
  upload: ['FileUpload'],
  dropzone: ['FileUpload'],
  hint: ['Tooltip'],
  'hover card': ['HoverCard'],
  'user card': ['HoverCard'],
  'agent card': ['HoverCard'],
  'profile card': ['HoverCard'],
  chip: ['Tag', 'Badge'],
  pill: ['Tag', 'Badge'],
  label: ['Tag', 'Badge'],
  form: ['Field', 'Input'],
  'form field': ['Field'],
  'text field': ['Input'],
  multiline: ['Textarea'],
  search: ['SearchInput', 'Command'],
  'command palette': ['Command'],
  'code block': ['CodeSnippet', 'CodeEditor'],
  copy: ['Copyable'],
  wizard: ['Stepper'],
  collapse: ['Accordion'],
  collapsible: ['Accordion'],
  disclosure: ['Accordion'],
  paginator: ['Pagination'],
  otp: ['InputOTP'],
  divider: ['Separator'],
  'keyboard shortcut': ['Kbd'],
  hotkey: ['Kbd'],
  filter: ['FilterInput', 'FilterDropdown', 'FilterCascade'],
  status: ['Badge', 'Indicator'],
};

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'for',
  'with',
  'of',
  'to',
  'in',
  'and',
  'or',
  'component',
  'ui',
]);

const singular = (word: string) => {
  // `checkboxes`, `switches`, `statuses` → `checkbox`, `switch`, `status`; then the plain rules.
  const w = word.length > 5 ? word.replace(/(x|z|ch|sh|ss|us)es$/, '$1') : word;
  return w.length > 4 && w.endsWith('ies')
    ? `${w.slice(0, -3)}y`
    : w.length > 3 && w.endsWith('s') && !w.endsWith('ss')
      ? w.slice(0, -1)
      : w;
};

/** `EmptyStates`, `empty-state`, `empty states` → `['empty', 'state']`; `Trash2` → `['trash', '2']`. */
export const words = (text: string): string[] =>
  text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([a-zA-Z])([0-9])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(w => w && !STOP_WORDS.has(w))
    .map(singular);

/** Share of query words found in `field` (prefix match for words of 4+ letters). */
export const coverage = (query: string[], field: string[]): number => {
  if (query.length === 0 || field.length === 0) return 0;
  const hits = query.filter(q => field.some(f => f === q || (q.length >= 4 && f.startsWith(q))));
  return hits.length / query.length;
};

/**
 * Outside the name, a match must explain most of the query: one word of "dark mode" in a
 * description is a coincidence, not an answer.
 */
const strong = (share: number) => (share >= 0.6 ? share : 0);
const strongCoverage = (query: string[], field: string[]) => strong(coverage(query, field));

function scoreComponent(
  component: ComponentMetadata,
  query: string,
  aliasHits: Map<string, string[]>,
): number {
  const q = query.trim().toLowerCase();
  const name = component.name.toLowerCase();

  if (name === q || words(component.name).join(' ') === words(query).join(' ')) return 100;
  const qw = words(query);
  // A sub-component's own name finds its owner: `TableEmptyState` → Table.
  if (component.subComponents.some(sub => words(sub.name).join(' ') === qw.join(' '))) return 85;
  // So does a camelCase prop name typed as is (`statusLabels` → Stepper); one-word props
  // (`disabled`, `text`) stay in the prop tier, or half the catalog would tie.
  const id = query.trim();
  if (/^[a-z]+[A-Z]/.test(id) && component.props.some(p => p.name === id)) return 95;
  // An alias scores by the share of the query it explains, together with the component's own
  // name: "confirmation modal" → Dialog 90, "dialog with form" → Field 45 (form), Dialog 30.
  const alias = aliasHits.get(component.name);
  const aliasScore = alias ? 90 * coverage(qw, [...alias, ...words(component.name)]) : 0;
  if (aliasScore === 90) return 90;
  if (q && name.startsWith(q)) return 80;
  if (q.length >= 3 && name.includes(q)) return 60;

  const nameScore = 60 * coverage(qw, words(component.name));
  const descScore = 40 * strong(coverage(qw, words(component.description ?? '')));
  const propScore =
    30 *
    strongCoverage(
      qw,
      component.props.flatMap(p => words(p.name)),
    );
  const variantScore =
    20 *
    strongCoverage(
      qw,
      component.variants.flatMap(v => [...words(v.name), ...v.options.flatMap(words)]),
    );
  const subScore =
    15 *
    strongCoverage(
      qw,
      component.subComponents.flatMap(s => words(s.name)),
    );

  return Math.round(Math.max(aliasScore, nameScore, descScore, propScore, variantScore, subScore));
}

/** Components whose alias phrase appears (as whole words) in the query → that phrase's words. */
function aliasMatches(query: string): Map<string, string[]> {
  const q = ` ${words(query).join(' ')} `;
  const hits = new Map<string, string[]>();
  for (const [phrase, targets] of Object.entries(ALIASES)) {
    const pw = words(phrase);
    if (q.includes(` ${pw.join(' ')} `)) {
      for (const t of targets) hits.set(t, [...(hits.get(t) ?? []), ...pw]);
    }
  }
  return hits;
}

/**
 * Word-based search over component names, descriptions, prop names, variants and sub-component
 * names, plus the `ALIASES` map. Prop types are not searched (they matched almost anything).
 * Weak matches are dropped: partial hits outside the name (see `strong`), and anything under half
 * the best score — a wrong answer costs an agent more than none.
 */
export function searchComponents(metadata: DesignSystemMetadata, query: string): SearchResult[] {
  const aliasHits = aliasMatches(query);
  const scored = metadata.components
    .map(c => ({
      name: c.name,
      description: c.description,
      importPath: c.importPath,
      score: scoreComponent(c, query, aliasHits),
    }))
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score);
  const best = scored[0]?.score ?? 0;
  return scored.filter(r => r.score >= best / 2);
}

export interface ExampleResult {
  component: string;
  /** `get_example` key (story name, qualified when ambiguous). */
  key: string;
  description?: string;
}

/**
 * Examples (stories) across every component that match the query: all words for a one- or
 * two-word query, at least half otherwise, and at least one word in the component or story name.
 * Ranked by words matched, then the component the query names (score 90+), then words in the
 * story name, then words in the component or story name, then the component's search rank.
 */
export function searchExamples(metadata: DesignSystemMetadata, query: string): ExampleResult[] {
  const qw = words(query);
  if (qw.length === 0) return [];
  const need = qw.length <= 2 ? qw.length : Math.ceil(qw.length / 2);
  const components = searchComponents(metadata, query);
  const rank = new Map(components.map((r, i) => [r.name, i]));
  const rankOf = (name: string) => rank.get(name) ?? rank.size;
  // The component the query names or aliases (score 90+) shows its own stories first:
  // "button" opens with Button's, not Alert's `WithCloseButton`.
  const named = new Map(components.filter(r => r.score >= 90).map((r, i) => [r.name, i]));
  const namedOf = (name: string) => named.get(name) ?? named.size;
  const aliasHits = aliasMatches(query);
  const has = (field: string[]) => (q: string) =>
    field.some(f => f === q || (q.length >= 4 && f.startsWith(q)));
  return metadata.components
    .flatMap(c =>
      exampleEntries(c).map(({ key, example }) => {
        // An alias stands in for the component's name ("modal" finds Dialog's examples) unless
        // the query names the component itself — "table with bulk actions" counts `table` once.
        const nameWords = words(c.name);
        const alias = qw.some(has(nameWords)) ? [] : (aliasHits.get(c.name) ?? []);
        const inName = has([...nameWords, ...alias, ...words(key)]);
        const inStory = has(words(key));
        const inDesc = has(words(example.description ?? ''));
        return {
          component: c.name,
          key,
          description: example.description,
          title: qw.filter(inName).length,
          story: qw.filter(inStory).length,
          all: qw.filter(q => inName(q) || inDesc(q)).length,
        };
      }),
    )
    .filter(r => r.all >= need && r.title > 0)
    .sort(
      (a, b) =>
        b.all - a.all ||
        namedOf(a.component) - namedOf(b.component) ||
        b.story - a.story ||
        b.title - a.title ||
        rankOf(a.component) - rankOf(b.component),
    )
    .map(({ component, key, description }) => ({
      component,
      key,
      ...(description && { description }),
    }));
}

/** `search_component` text: the components, then the examples that show the pattern. */
export function formatSearchResults(metadata: DesignSystemMetadata, query: string): string {
  const components = searchComponents(metadata, query).slice(0, 10);
  const examples = searchExamples(metadata, query).slice(0, 5);
  const lines: string[] = [];
  if (components.length > 0) {
    for (const r of components) {
      lines.push(
        `- **${r.name}**${r.description ? ` — ${r.description}` : ''}\n  Import: \`${r.importPath}\``,
      );
    }
  } else lines.push(`No components found for "${query}".`);
  if (examples.length > 0) {
    lines.push('', '## Matching examples', '');
    for (const e of examples) {
      lines.push(
        `- ${call({ component: e.component, example: e.key })}${e.description ? ` — ${oneLine(e.description, 100)}` : ''}`,
      );
    }
    lines.push('', 'Code: `get_example` with these arguments.');
  }
  if (components.length === 0 && examples.length === 0) {
    lines.push(
      '',
      'For a screen, flow or styling rule try `list_guidelines`; for a colour or spacing value, `search_token`; for an icon, `search_icon`.',
    );
  }
  return lines.join('\n');
}
