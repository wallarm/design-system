import path from 'node:path';

import type {
  ComponentMetadata,
  ExampleMetadata,
  Guideline,
  PropMetadata,
  TokenCategory,
} from '@wallarm-org/mcp-core';

// Mirrors the Storybook sidebar (`storySort` in packages/design-system/.storybook/preview.tsx).
const CATEGORY_ORDER = [
  'Actions',
  'Inputs',
  'Inputs Date',
  'Data Display',
  'Charts',
  'Status Indication',
  'Messaging',
  'Loading',
  'Overlay',
  'Navigation',
  'Layout',
  'Pages',
  'AI',
  'AI Characters',
  'Typography',
  'Primitives',
];

// The order inside a group, where Storybook sets one (the same `storySort`); `*` is everything
// not named, by the alphabet. Chart goes last: it is the card the charts sit in, not a chart.
const ITEM_ORDER: Record<string, string[]> = {
  Charts: ['BarList', 'PieChart', 'LineChart', 'HorizontalBarStack', 'Metric', '*', 'Chart'],
};

const GITHUB_COMPONENTS =
  'https://github.com/wallarm/design-system/tree/main/packages/design-system/src/components';
const STORYBOOK_ROOT = 'https://design.wallarm.com/storybook/';
const STORYBOOK = `${STORYBOOK_ROOT}?path=/docs`;

export const toStoryId = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Inline code spans are literal in MDX, so they are left as written.
export const escapeMdx = (text: string): string =>
  text
    .split(/(`[^`]*`)/)
    .map((part, i) =>
      i % 2 ? part : part.replace(/[{}]/g, '\\$&').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    )
    .join('');

export const escapeCell = (text: string): string =>
  escapeMdx(text)
    .replace(/\|/g, '\\|')
    .replace(/\s*\n\s*/g, ' ')
    .trim();

const codeCell = (text: string): string =>
  `\`${text.replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ')}\``;

export function renderPropsTable(props: PropMetadata[]): string {
  const rows = props.map(
    p =>
      `| ${p.name}${p.required ? ' *' : ''} | ${codeCell(p.type)} | ${p.defaultValue ? codeCell(p.defaultValue) : ''} | ${escapeCell(p.description ?? '')} |`,
  );
  return ['| Prop | Type | Default | Description |', '| --- | --- | --- | --- |', ...rows].join(
    '\n',
  );
}

const words = (name: string): string[] =>
  name.split(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/);

export const kebab = (name: string): string => words(name).join('-').toLowerCase();

// 'WithFooter' → 'With footer'; acronyms ('OTP') keep their case.
const humanize = (name: string): string =>
  words(name)
    .map((w, i) => (i === 0 || /^[A-Z0-9]+$/.test(w) ? w : w.toLowerCase()))
    .join(' ');

// Longer than any backtick run in the code, so the code can't close the fence.
const fence = (code: string, lang = 'tsx'): string => {
  const longest = Math.max(0, ...[...code.matchAll(/`+/g)].map(m => m[0].length));
  const ticks = '`'.repeat(Math.max(3, longest + 1));
  return `${ticks}${lang}\n${code}\n${ticks}`;
};

const loader = (base: string, storyFile: string | undefined): string =>
  `() => import('${base}/${storyFile}')`;

const storyPreview = (e: ExampleMetadata, base: string, hero = false): string =>
  `<StoryPreview load={${loader(base, e.storyFile)}} name='${e.name}'${hero ? ' hero' : ''}>\n\n${fence(e.code)}\n\n</StoryPreview>`;

/** `!autodocs` stories (heavy, document-scroll driven) are kept off docs pages: code + link only. */
const isLive = (e: ExampleMetadata): boolean => !e.tags?.includes('!autodocs');

const storyLink = (e: ExampleMetadata): string =>
  `[Open in Storybook](${STORYBOOK_ROOT}?path=/story/${toStoryId(e.storyTitle ?? '')}--${kebab(e.name)})`;

const exampleBlock = (e: ExampleMetadata, level: string, base: string): string =>
  [
    `${level} ${humanize(e.name)}`,
    e.description ? escapeMdx(e.description) : '',
    ...(isLive(e) ? [storyPreview(e, base)] : [fence(e.code), storyLink(e)]),
  ]
    .filter(Boolean)
    .join('\n\n');

const lastSegment = (title: string | undefined): string => title?.split('/').at(-1) ?? '';

const CATEGORY_LABELS: Record<string, string> = {
  'Inputs Date': 'Date & Time',
  'Status Indication': 'Status',
  AI: 'AI Assistant',
};

/**
 * The agent characters' showcase pages: standalone HTML pages (kept with Storybook's assets,
 * copied under `docs/public`) that open their category in the sidebar.
 */
export const SHOWCASE_CATEGORY = 'AI Characters';
export const SHOWCASE_PAGES = [
  {
    label: 'Meet the new agents',
    slug: 'meet-the-new-agents',
    file: 'agent-characters/index.html',
    description:
      'Wally and the agent characters: who they are, how the kit works, the builder and the brand rules.',
  },
  {
    label: 'Squish the agents',
    slug: 'squish-the-agents',
    file: 'agent-characters-3d/index.html',
    description:
      'The agent characters in 3D: turn them, squish them, shoot them in photo mode and take the print files.',
  },
] as const;

/** Doc page that keeps the sidebar (styles/global.css `.look-demo` drops the rest of the doc chrome) and shows a showcase page whole. */
export const renderShowcasePage = (page: (typeof SHOWCASE_PAGES)[number]): string =>
  [
    `---\ntitle: ${JSON.stringify(page.label)}\ndescription: ${JSON.stringify(page.description)}\npageType: doc-wide\nfooter: false\n---`,
    "import { withBase } from '@rspress/core/runtime';",
    `<iframe\n  title=${JSON.stringify(page.label)}\n  src={withBase('/${page.file}')}\n  className='look-demo'\n/>\n`,
  ].join('\n\n');

const category = (c: ComponentMetadata): string => c.examples[0]?.storyTitle?.split('/')[0] ?? '';

const categoryLabel = (cat: string): string => CATEGORY_LABELS[cat] ?? cat;

const usageImports = (c: ComponentMetadata, first: ExampleMetadata): string => {
  const imports = [...first.code.matchAll(/^import[\s\S]*?from '([^']+)';?$/gm)]
    .filter(m => m[1]?.startsWith('@wallarm-org/design-system'))
    .map(m => m[0]);
  return imports.length ? imports.join('\n') : `import { ${c.name} } from '${c.importPath}';`;
};

/**
 * A component's guide (`<Name>.guide.md` beside its code): the hand-written sections of its page.
 * `examples` in the front matter picks the stories the page shows, in that order; without it the
 * page shows them all.
 */
export interface ComponentGuide {
  examples?: string[];
  sections: { title: string; body: string }[];
}

export function parseGuide(markdown: string): ComponentGuide {
  const [, front = '', text = markdown] = markdown.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  const list = front.match(/^examples:\s*\[([^\]]*)\]/m)?.[1];
  const examples = list
    ?.split(',')
    .map(name => name.trim())
    .filter(Boolean);
  const sections = text
    .split(/^## /m)
    .slice(1)
    .map(part => {
      const [title = '', ...body] = part.split('\n');
      return { title: title.trim(), body: body.join('\n').trim() };
    });
  return { ...(examples?.length && { examples }), sections };
}

/** Each export of a guide module (`export const Name = …`), as written. */
export const guideExports = (source: string): Record<string, string> =>
  Object.fromEntries(
    source
      .split(/^(?=export const )/m)
      .map(block => [block.match(/^export const (\w+)/)?.[1], block.trim()] as const)
      .filter((entry): entry is [string, string] => !!entry[0]),
  );

const A11Y = 'Accessibility';
/** Where the guide's sections sit on the page: what to do before the examples, pointers last. */
/** About is the guide's own, longer text of what the component is; without it the page uses the story description. */
const ABOUT = 'About';
const GUIDE_LEAD = ['Anatomy', 'Best practices'];
const GUIDE_END = ['Related'];
/** On a guided page everything after the front matter, the title and the links is in the tabs. */
const TABS_FROM = 3;
/** Sections where a component named in backticks becomes a link to its page. */
const GUIDE_LINKED = ['About', 'Best practices', A11Y, 'Related'];

/** A run of `- Do: …` / `- Don't: …` items: the rows of the Best practices frame. */
const PRACTICES = /(?:^- (?:Do|Don't): .+\n?)+/gm;
const practices = (list: string): string => {
  const rows = [...list.matchAll(/^- (Do|Don't): (.+)$/gm)].map(
    ([, kind, text]) =>
      `<Practice kind='${kind === 'Do' ? 'do' : 'dont'}'>\n\n${text}\n\n</Practice>`,
  );
  return `<div className='practices'>\n\n${rows.join('\n\n')}\n\n</div>\n`;
};

const DODONT = /^```dodont\ndo:\s*(\w+)\s*\|\s*(.+)\ndont:\s*(\w+)\s*\|\s*(.+)\n```$/gm;

export interface GuideOptions {
  guide: ComponentGuide;
  /** Import path of the guide module from the page, and its exports' source. */
  module?: { path: string; exports: Record<string, string> };
  link: (name: string) => string | undefined;
}

const guideSection = (
  c: ComponentMetadata,
  section: ComponentGuide['sections'][number],
  { module, link }: GuideOptions,
): string => {
  let body = escapeMarkdown(section.body);
  if (GUIDE_LINKED.includes(section.title)) {
    body = body.replace(/`([A-Z]\w+)`/g, (code, name: string) => {
      const href = name === c.name ? undefined : link(name);
      return href ? `[${code}](${href})` : code;
    });
  }
  body = body.replace(DODONT, (_, good: string, goodLine: string, bad: string, badLine: string) => {
    const md = [
      `Do: ${escapeMdx(goodLine)}`,
      fence(module?.exports[good] ?? ''),
      `Don't: ${escapeMdx(badLine)}`,
      fence(module?.exports[bad] ?? ''),
    ].join('\n\n');
    if (!module) return md;
    // The line under a canvas is plain text: links and code marks stay in the Markdown twin only.
    const plain = (text: string) =>
      text.replace(/\[`?([^\]`]+)`?\]\([^)]*\)/g, '$1').replace(/`/g, '');
    const side = (name: string, caption: string) =>
      JSON.stringify({ name, caption: plain(caption) });
    return `<DoDont load={() => import('${module.path}')} do={${side(good, goodLine)}} dont={${side(bad, badLine)}}>\n\n${md}\n\n</DoDont>`;
  });
  body = body.replace(PRACTICES, practices);
  // `[[Enter]]` is a key cap.
  body = body.replace(/\[\[([^\]\n]+)\]\]/g, '<KeyCap>$1</KeyCap>');
  return relatedCards(`## ${section.title}\n\n${body}\n`).trim();
};

export function renderComponentPage(
  c: ComponentMetadata,
  opts: { storyImportBase: string; hasSubcomponents: boolean; guide?: GuideOptions },
): string | null {
  const [first] = c.examples;
  if (!first) return null;
  const lead = c.examples.find(isLive);
  const picked = opts.guide?.guide.examples;
  const all = c.examples.filter(e => e !== lead);
  const curated = picked?.flatMap(name => all.filter(e => e.name === name)) ?? [];
  const rest = curated.length ? curated : all;
  const base = opts.storyImportBase;
  const out: string[] = [];
  const guided = (pick: (title: string) => boolean) =>
    opts.guide
      ? opts.guide.guide.sections
          .filter(s => pick(s.title))
          .map(s => guideSection(c, s, opts.guide as GuideOptions))
      : [];

  out.push(
    `---\ntitle: ${JSON.stringify(c.name)}\ndescription: ${JSON.stringify(c.description || `${c.name}: live examples, usage and props for the ${c.name} component.`)}\n---`,
  );
  out.push(`# ${c.name}`);
  const links = `[Source](${GITHUB_COMPONENTS}/${c.name}) · [Storybook](${STORYBOOK}/${toStoryId(first.storyTitle ?? '')}--overview)`;
  if (opts.guide) {
    // A guided page opens on the component itself; what it is comes next, as About. Its links
    // stand right under the title, so they share a row with the page actions (global.css).
    out.push(`<div data-slot="page-links">\n\n${links.replace(' · ', ' ')}\n\n</div>`);
    if (lead) out.push(storyPreview(lead, base, true));
    const about = guided(title => title === ABOUT);
    if (about.length) out.push(...about);
    else out.push('## About', ...(c.description ? [escapeMdx(c.description)] : []));
    out.push(fence(usageImports(c, lead ?? first)));
    out.push(...guided(title => GUIDE_LEAD.includes(title)));
  } else {
    if (c.description) out.push(escapeMdx(c.description));
    out.push(links);
    if (lead) out.push(storyPreview(lead, base));
    out.push('## Usage', fence(usageImports(c, lead ?? first)));
  }

  const examples: string[] = [];
  if (rest.length) {
    examples.push('## Examples');
    const files = [...new Set(c.examples.map(e => e.storyFile))];
    if (files.length > 1) {
      for (const file of files) {
        const group = rest.filter(e => e.storyFile === file);
        if (!group.length) continue;
        examples.push(`### ${lastSegment(group[0]?.storyTitle)}`);
        for (const e of group) examples.push(exampleBlock(e, '####', base));
      }
    } else {
      for (const e of rest) examples.push(exampleBlock(e, '###', base));
    }
  }

  // Empty tables are skipped; some roots (Dialog, Tabs, …) have no extracted props.
  const props: string[] = [];
  const subs = c.subComponents.filter(sub => sub.props.length);
  if (c.props.length || subs.length) props.push('## Props');
  if (c.props.length) props.push(renderPropsTable(c.props));
  for (const sub of subs) props.push(`### ${sub.name}`, renderPropsTable(sub.props));
  if (opts.hasSubcomponents && lead) {
    props.push(
      '## Explorer',
      `<Explorer load={${loader(base, lead.storyFile)}} name='${lead.name}' />`,
    );
  }

  if (!opts.guide) {
    out.push(...examples, ...props);
    return `${out.join('\n\n')}\n`;
  }

  // A guided page is three tabs under the title; Related closes the page on every tab.
  const a11y = guided(title => title === A11Y);
  const overview = [
    ...out.splice(TABS_FROM),
    ...examples,
    ...guided(title => ![ABOUT, ...GUIDE_LEAD, ...GUIDE_END, A11Y].includes(title)),
  ];
  const tabs = [
    { name: 'Overview', body: overview },
    { name: 'Properties', body: props },
    { name: A11Y, body: a11y },
  ].filter(tab => tab.body.length);
  out.push(
    `<PageTabs tabs={${JSON.stringify(tabs.map(tab => tab.name))}}>`,
    ...tabs.flatMap(tab => [`<PageTab name='${tab.name}'>`, ...tab.body, '</PageTab>']),
    '</PageTabs>',
    ...guided(title => GUIDE_END.includes(title)),
  );
  return `${out.join('\n\n')}\n`;
}

const byCategory = (components: ComponentMetadata[]): [string, ComponentMetadata[]][] => {
  const groups = new Map<string, ComponentMetadata[]>();
  for (const c of components.filter(c => c.examples.length)) {
    const cat = category(c);
    groups.set(cat, [...(groups.get(cat) ?? []), c]);
  }
  const rank = (cat: string): number => {
    const i = CATEGORY_ORDER.indexOf(cat);
    return i === -1 ? CATEGORY_ORDER.length : i;
  };
  return [...groups]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([cat, list]) => {
      const order = ITEM_ORDER[cat];
      const place = (name: string): number => {
        if (!order) return 0;
        const i = order.indexOf(name);
        return i === -1 ? order.indexOf('*') : i;
      };
      return [
        cat,
        list.sort((a, b) => place(a.name) - place(b.name) || a.name.localeCompare(b.name)),
      ];
    });
};

/** A section's landing page (theme SectionOverview); it goes first in the section's page list
 * (`_meta.json`, or `_section.json` for the sections that share a tab's sidebar, see
 * docsSidebar.ts). */
export const OVERVIEW = { type: 'file', name: 'index', label: 'Overview' } as const;

export function renderComponentsMeta(
  components: ComponentMetadata[],
  opts: { newComponents: Set<string>; drafts?: Set<string> },
): string {
  // A page with no guide yet is a draft and says so; that matters more than being new.
  const tagOf = (name: string) =>
    opts.drafts?.has(name) ? 'wip' : opts.newComponents.has(name) ? 'new' : undefined;
  const groups = byCategory(components).map(([cat, list]) => ({
    type: 'custom-link',
    label: categoryLabel(cat),
    collapsible: true,
    collapsed: false,
    items: [
      ...(cat === SHOWCASE_CATEGORY
        ? SHOWCASE_PAGES.map(p => ({
            type: 'custom-link',
            label: p.label,
            link: `/components/${p.slug}`,
          }))
        : []),
      ...list.map(c => ({
        type: 'custom-link',
        label: c.name,
        link: `/components/${kebab(c.name)}`,
        ...(tagOf(c.name) && { tag: tagOf(c.name) }),
      })),
    ],
  }));
  return `${JSON.stringify([OVERVIEW, ...groups], null, 2)}\n`;
}

export const titleCase = (kebab: string): string =>
  kebab
    .split('-')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

// The foundation page that explains a token category, by the category's prefix.
const TOKEN_GUIDES: [prefix: string, title: string, page: string][] = [
  ['colors', 'Color', 'color'],
  ['semantic', 'Color', 'color'],
  ['spacing', 'Spacing', 'spacing'],
  ['typography', 'Typography', 'typography'],
  ['radius', 'Radius and elevation', 'radius-elevation'],
  ['shadow', 'Radius and elevation', 'radius-elevation'],
  ['focus', 'Focus', 'focus'],
  ['motion', 'Motion', 'motion'],
  ['icon', 'Icons', 'icons'],
];

export function renderTokensPage(tokens: TokenCategory[]): string {
  const out = [
    '---\ntitle: "Tokens"\ndescription: "Wallarm design system tokens: color palettes, semantic light and dark colors, spacing, typography, radius, shadow, blur, focus and icon sizes, with their values."\n---',
    '# Tokens',
    'Every token of the system with its value: the index. Each group links to the page that says how to use it. Click a name or a value to copy it.',
  ];
  for (const cat of tokens) {
    out.push(`## ${titleCase(cat.name)}`);
    const guide = TOKEN_GUIDES.find(([prefix]) => cat.name.startsWith(prefix));
    if (guide) out.push(`How to use: [${guide[1]}](./${guide[2]}).`);
    if (cat.name.includes('syntax')) out.push('Code-managed mapping — do not override.');
    const rows = cat.tokens.map(t => `| ${escapeCell(t.name)} | ${escapeCell(t.value)} |`);
    const table = ['| Token | Value |', '| --- | --- |', ...rows].join('\n');
    // JSON is a valid JS expression; only the line separators need escaping.
    const json = JSON.stringify(cat.tokens.map(({ name, value }) => ({ name, value })))
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
    out.push(
      `<TokenTable category=${JSON.stringify(cat.name)} tokens={${json}}>\n\n${table}\n\n</TokenTable>`,
    );
  }
  return `${out.join('\n\n')}\n`;
}

export const renderChangelogPage = (changelogMd: string): string =>
  `---\ntitle: "Changelog"\ndescription: "Release notes for every @wallarm-org/design-system version."\n---\n\n# Changelog\n\n${changelogMd}`;

/** Maps a component name to its docs page; sub-components (`AvatarName`, `Toaster`) go to their owner's page. */
export function componentPageResolver(
  components: ComponentMetadata[],
): (name: string) => string | undefined {
  const pages = new Set(components.filter(c => c.examples.length).map(c => c.name));
  const owners = new Map(components.flatMap(c => c.subComponents.map(s => [s.name, c.name])));
  const byLength = [...pages].sort((a, b) => b.length - a.length);
  return name => {
    const owner = pages.has(name)
      ? name
      : (owners.get(name) ?? byLength.find(p => name.startsWith(p)));
    return owner && pages.has(owner) ? `/components/${kebab(owner)}` : undefined;
  };
}

const componentLinks = (names: string[], link: (name: string) => string | undefined): string =>
  names
    .map(n => {
      const href = link(n);
      return href ? `[\`${n}\`](${href})` : `\`${n}\``;
    })
    .join(', ');

/**
 * The components a guideline uses. On the site this is the `ComponentList` block (a long list
 * folds behind a "+N more" button; templates use 25-100 components); the Markdown line inside it
 * is what the .md / llms output keeps.
 */
const componentsLine = (names: string[], link: (name: string) => string | undefined): string => {
  const items = names.map(name => ({ name, href: link(name) }));
  return `<ComponentList items={${JSON.stringify(items)}}>\n\n**Components:** ${componentLinks(names, link)}\n\n</ComponentList>`;
};

/** `../foundations/spacing.md#rules` in guideline `patterns/x` → `/foundations/spacing#rules`. */
export const rewriteGuidelineLinks = (markdown: string, slug: string): string =>
  markdown.replace(
    /\]\((?![a-z]+:|\/|#)([^)\s#]+)\.md(#[^)\s]*)?\)/g,
    (_, target: string, hash = '') =>
      `](${path.posix.join('/', path.posix.dirname(slug), target)}${hash})`,
  );

/** escapeMdx for prose lines only; fenced code renders as code and is left as written. */
export const escapeMarkdown = (markdown: string): string => {
  let fence = '';
  return markdown
    .split('\n')
    .map(line => {
      const [, run = '', info = ''] = line.match(/^\s*(`{3,}|~{3,})\s*(\S*)/) ?? [];
      if (!fence) {
        fence = run;
        return fence ? line : escapeMdx(line);
      }
      // Closes on the same character, at least as long, with no info string.
      if (run[0] === fence[0] && run.length >= fence.length && !info) fence = '';
      return line;
    })
    .join('\n');
};

const byOrder = (guidelines: Guideline[]): Guideline[] =>
  [...guidelines].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

const pageName = (g: Guideline): string => g.slug.split('/').at(-1) ?? g.slug;

/** A story the guideline embeds: `tsx story=<Name>` fences (resolved ```story refs). */
const STORY_FENCE = /^(`{3,})tsx story=(\S+)\n([\s\S]*?)\n\1$/gm;

/** Each embedded story fence becomes a full-bleed live preview with its code. */
export const embedStories = (markdown: string, storyFile: string, base: string): string =>
  markdown.replace(
    STORY_FENCE,
    (_, _ticks: string, name: string, code: string) =>
      `<StoryPreview load={${loader(base, storyFile)}} name='${name}' fullscreen>\n\n${fence(code)}\n\n</StoryPreview>`,
  );

/** The Examples section of a guideline, up to the next section. */
const EXAMPLES = /^## Examples\n([\s\S]*?)(?=^## |(?![\s\S]))/m;
const PREVIEW = /<StoryPreview [^\n]* name='(\S+)' fullscreen>\n[\s\S]*?\n<\/StoryPreview>/g;

/**
 * Each example gets a heading of its own, so the page outline lists the examples one by one,
 * and one line of text: the guideline's. The story's own description says the same again at
 * length, so it stays in the story.
 */
export const titleExamples = (markdown: string): string =>
  markdown.replace(EXAMPLES, (_, body: string) => {
    let last = 0;
    const out: string[] = [];
    for (const match of body.matchAll(PREVIEW)) {
      const [line] = body
        .slice(last, match.index)
        .trim()
        .split(/\n\s*\n/);
      out.push(`### ${humanize(match[1] ?? '')}`, ...(line ? [line] : []), match[0]);
      last = (match.index ?? 0) + match[0].length;
    }
    const tail = body.slice(last).trim();
    return `${['## Examples', ...out, ...(tail ? [tail] : [])].join('\n\n')}\n\n`;
  });

/** The Related section of a guideline, up to the next section. */
const RELATED = /^## Related\n([\s\S]*?)(?=^## |(?![\s\S]))/m;
const RELATED_LINK = /\[([^\]]+)\]\((\/[^)\s]+)\)/g;

/**
 * Related pages become cards (the theme's RelatedCards) instead of a list of links. A line
 * with one link and a reason after it (`- [Page](/x): why`) keeps the reason on the card.
 */
export const relatedCards = (markdown: string): string =>
  markdown.replace(RELATED, (section, body: string) => {
    const links = body
      .split('\n')
      .flatMap(line => {
        const found = [...line.matchAll(RELATED_LINK)];
        const note = found.length === 1 ? line.match(/\)\s*:\s*(.+?)\.?\s*$/)?.[1] : undefined;
        return found.map(([, text, link]) => ({
          text: (text ?? '').replace(/`/g, ''),
          link: (link ?? '').replace(/#.*$/, ''),
          ...(note && {
            // The note is a prop, not Markdown: undo the escapes made for MDX text.
            note: note
              .replace(/`/g, '')
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .replace(/&amp;/g, '&')
              .replace(/\\([{}])/g, '$1')
              .replace(/^./, c => c.toUpperCase()),
          }),
        }));
      })
      .filter((item, i, all) => all.findIndex(other => other.link === item.link) === i);
    return links.length
      ? `## Related\n\n<RelatedCards links={${JSON.stringify(links)}} />\n\n`
      : section;
  });

// A site block is MDX already: it is cut out before the guideline's Markdown is escaped.
const VISUAL_MARK = '\u0000';
const escapeVisuals = (markdown: string, clean: (text: string) => string): string =>
  markdown
    .split(VISUAL_MARK)
    .map((part, i) => (i % 2 ? part : clean(part)))
    .join('');

export function renderGuidelinePage(
  g: Guideline,
  link: (name: string) => string | undefined,
  opts: {
    storyImportBase?: string;
    visuals?: { before: string; mdx: string }[];
    /** A story shown live under the intro, before the first section: what the page is about. */
    hero?: string;
    /** Site pages the guideline cannot link to (it ships to agents too): more lines for Related, its last section. */
    related?: string[];
  } = {},
): string {
  const base = opts.storyImportBase;
  // The site's own blocks (scripts/foundationVisuals.ts) go in front of the lines they name.
  const withVisuals = (opts.visuals ?? []).reduce(
    (markdown, visual) => {
      const at = markdown.split('\n').indexOf(visual.before);
      if (at === -1) {
        throw new Error(`${g.slug}: no line "${visual.before}" to put a visual before`);
      }
      return markdown.replace(
        `\n${visual.before}\n`,
        `\n${VISUAL_MARK}${visual.mdx}${VISUAL_MARK}\n\n${visual.before}\n`,
      );
    },
    [g.markdown.trim(), ...(opts.related ?? [])].join('\n'),
  );
  const escaped = escapeVisuals(withVisuals, text =>
    escapeMarkdown(rewriteGuidelineLinks(text, g.slug)),
  );
  const embedded = base
    ? titleExamples(embedStories(escaped, `${pageName(g)}.stories.tsx`, base))
    : escaped;
  const body = relatedCards(embedded);
  const components = g.components.length ? componentsLine(g.components, link) : '';
  // The components block goes under the intro: the first paragraph after the H1, which the body
  // always starts with. What the page is comes first, what it is built with second. A body
  // that opens with something else (a heading, code) has no intro, so the block leads.
  const [h1, ...rest] = body.split('\n');
  const [first = '', ...blocks] = rest
    .join('\n')
    .trim()
    .split(/\n\s*\n/);
  const intro = /^(#|```|<|\||[-*] )/.test(first) ? '' : first;
  const after = (intro ? blocks : [first, ...blocks]).join('\n\n');
  const hero =
    base && opts.hero
      ? `<StoryPreview load={${loader(base, `${pageName(g)}.stories.tsx`)}} name='${opts.hero}' fullscreen hideCode />`
      : '';
  const content = h1?.startsWith('# ')
    ? [h1, intro, components, hero, after]
    : [`# ${escapeMdx(g.title)}`, components, body];
  return `---\ntitle: ${JSON.stringify(g.title)}\ndescription: ${JSON.stringify(g.description)}\n---\n\n${content.filter(Boolean).join('\n\n')}\n`;
}

/** Sidebar order: guideline pages by `order`, around the fixed pages of the section. */
export const renderGuidelinesMeta = (
  guidelines: Guideline[],
  opts: { before?: (string | typeof OVERVIEW)[]; after?: string[] } = {},
): string =>
  `${JSON.stringify([...(opts.before ?? []), ...byOrder(guidelines).map(pageName), ...(opts.after ?? [])])}\n`;

/** A template's gallery card data, in page order: rspress.config.ts passes it to the site as a define. */
export interface TemplateCardData {
  slug: string;
  title: string;
  description: string;
  stories: string[];
}

export const templateCards = (templates: Guideline[]): TemplateCardData[] =>
  byOrder(templates).map(g => ({
    slug: g.slug,
    title: g.title,
    description: g.description,
    stories: (g.stories ?? []).map(s => s.name),
  }));

const TEMPLATES_LEAD = [
  'A template is a whole product screen, already put together from the components and patterns of the design system: a dashboard, a list of events, a detail page, a settings page. Nobody starts from a blank screen: a new screen begins from one that already works.',
  '## Why start from a template',
  [
    '- The layout is decided. The frame, the page header, where filters, tables and drawers go: all of it is in place, so nobody guesses it again.',
    '- Screens stay consistent. Two teams that start from the same template end up with screens that look and behave like one product.',
    '- The hard states are done. Every template comes with its loading, empty and error states, the ones that get skipped when a screen is built from scratch.',
  ].join('\n'),
  '## How to use one',
  [
    '- Pick the template closest to the screen you are building. Close is enough: you are choosing a layout, not the content.',
    '- Open its page and try it live. Click through it, then open it full screen and switch its states.',
    '- Copy the code and put your data in. Keep the structure; change it only where your screen really differs.',
  ].join('\n'),
  '## With an AI assistant',
  'Templates matter most when a model builds the screen. Left with a blank screen, a model invents a layout, and every invented layout is a little different. Given a template, it starts from a screen that already follows the rules.',
  [
    '- The model does not guess the base layout or how the parts work together. It reads both from the template.',
    '- Ask for the closest template as the main start, plus two alternatives. You compare three real starts instead of accepting the first idea.',
    '- The [MCP server](/ai/mcp) gives an assistant every template with its code, so "start from the closest template" is something it can actually do.',
  ].join('\n'),
];

/**
 * The Templates overview: what a template is and how to use one, then a card per template (the
 * theme's SectionOverview). The live screens are on the templates' own pages.
 */
export const renderTemplatesIndex = (): string =>
  [
    `---\ntitle: "Templates"\ndescription: ${JSON.stringify('Whole product screens built from Wallarm design system components. Pick the closest one, try it live, switch its states and copy the code.')}\npageType: doc-wide\noutline: false\n---`,
    '# Templates',
    TEMPLATES_LEAD[0],
    '<SectionOverview />',
    ...TEMPLATES_LEAD.slice(1),
  ]
    .join('\n\n')
    .concat('\n');

const PATTERNS_INTRO =
  'How the components combine into product screens: layouts, tables, drawers, forms, filters and feedback, with the rules behind them.';

const PATTERNS_LEAD = [
  'A pattern is an agreed answer to a situation that keeps coming up: confirming a delete, filtering a list, opening the details of a row, saving a form. A component says what a part is. A pattern says how the parts work together and how the screen behaves.',
  '## Why patterns',
  [
    '- For the people who use the product: the same situation works the same way everywhere. Learned once, it is expected the next time: where the filter is, what a row click opens, how a destructive action asks first.',
    '- For the people who build it: the decision is already made. Time goes to what is new in the screen, not to how a drawer closes.',
    '- For the platform: screens from different teams read as one product, and a fix to a pattern improves every screen that follows it.',
  ].join('\n'),
  '## What a pattern gives you',
  [
    '- When to use it, and what to reach for when it does not fit.',
    '- The rules: structure, spacing, behavior and the words on the screen.',
    '- The states: loading, empty, error and the ones in between.',
    '- What stays yours: the data, the routing and the calls your app owns.',
    '- Live examples with code to copy.',
  ].join('\n'),
  '## With an AI assistant',
  'A model knows the components but not our habits. Without a pattern it picks a plausible way to confirm, filter or save, and a slightly different one each time. A pattern gives it the one way we use.',
  [
    '- The rules are written as rules, so a model can follow them instead of guessing what feels right.',
    '- Through the [MCP server](/ai/mcp) an assistant reads the matching pattern before it composes a screen.',
    '- Patterns and [templates](/templates/) work as a pair: a template is the whole screen to start from, patterns keep each part right as the screen changes.',
  ].join('\n'),
];

/**
 * The Patterns overview: what a pattern is, who it serves and what its page holds, then a card
 * per pattern (the theme's SectionOverview).
 */
export const renderPatternsIndex = (): string =>
  [
    `---\ntitle: "Patterns"\ndescription: ${JSON.stringify(PATTERNS_INTRO)}\npageType: doc-wide\noutline: false\n---`,
    '# Patterns',
    PATTERNS_LEAD[0],
    '<SectionOverview />',
    ...PATTERNS_LEAD.slice(1),
  ]
    .join('\n\n')
    .concat('\n');

/**
 * A section's overview page: the theme's SectionOverview renders a card per page of the section's
 * sidebar, so the page carries no list of its own. Wide, without the outline, the sidebar stays.
 * The description always goes to the page's metadata; `lead: false` keeps it off the page, for a
 * section whose cards say it all. `body` replaces the lead on the page with a few blocks of
 * its own (a line and a short list), while the description still goes to the metadata.
 */
export const renderSectionIndex = (
  title: string,
  intro: string,
  { lead = true, body }: { lead?: boolean; body?: string[] } = {},
): string =>
  [
    `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(intro)}\npageType: doc-wide\noutline: false\n---`,
    `# ${title}`,
    ...(body ?? (lead ? [intro] : [])),
    '<SectionOverview />\n',
  ].join('\n\n');
