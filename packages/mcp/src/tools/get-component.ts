import type {
  ComponentMetadata,
  CompositionMetadata,
  DesignSystemMetadata,
  ExampleMetadata,
  GuidelinesMetadata,
  PropMetadata,
  SubComponentMetadata,
} from '@wallarm-org/mcp-core';

import { formatPropsTable, oneLine, paginate } from './format';
import { formatRelatedGuidelines, relatedGuidelines } from './guidelines';

export function getComponent(
  metadata: DesignSystemMetadata,
  name: string,
): ComponentMetadata | undefined {
  return metadata.components.find(c => c.name.toLowerCase() === name.toLowerCase());
}

/** The component that exports `name` as a sub-component (case-insensitive). */
export function findSubComponentOwner(
  metadata: DesignSystemMetadata,
  name: string,
): { component: ComponentMetadata; sub: SubComponentMetadata } | undefined {
  const n = name.toLowerCase();
  for (const component of metadata.components) {
    const sub = component.subComponents.find(s => s.name.toLowerCase() === n);
    if (sub) return { component, sub };
  }
  return undefined;
}

const storyName = (example: ExampleMetadata) => example.storyTitle?.split('/').at(-1) ?? 'Story';

/**
 * Examples in reading order, as the docs page shows them: the lead story (the first one, usually
 * `Basic`), then the ones the guide features (front matter `examples`) in its order, then the rest.
 */
const orderedExamples = (
  component: Pick<ComponentMetadata, 'examples' | 'guide'>,
): ExampleMetadata[] => {
  const featured = component.guide?.examples ?? [];
  const lead = component.examples[0];
  const rank = (e: ExampleMetadata) => {
    if (e === lead) return -1;
    const i = featured.indexOf(e.name);
    return i === -1 ? featured.length : i;
  };
  return component.examples
    .map((example, index) => ({ example, index }))
    .sort((a, b) => rank(a.example) - rank(b.example) || a.index - b.index)
    .map(({ example }) => example);
};

/** Example keys for `get_example`: the story name, qualified with the story file when ambiguous. */
export function exampleEntries(
  component: Pick<ComponentMetadata, 'examples'> & Partial<Pick<ComponentMetadata, 'guide'>>,
): { key: string; example: Example }[] {
  const counts = new Map<string, number>();
  for (const e of component.examples) counts.set(e.name, (counts.get(e.name) ?? 0) + 1);
  return orderedExamples(component).map(example => ({
    key:
      (counts.get(example.name) ?? 0) > 1 ? `${storyName(example)}/${example.name}` : example.name,
    example,
  }));
}

/**
 * Props most sub-components share (forwarded HTML attributes such as `id`, `title`, `tabIndex`).
 * Required or documented props are never treated as shared noise.
 */
function sharedProps(subs: SubComponentMetadata[]): Set<string> {
  const counts = new Map<string, number>();
  for (const sub of subs) {
    for (const p of sub.props) {
      if (!p.required && !p.description) counts.set(p.name, (counts.get(p.name) ?? 0) + 1);
    }
  }
  const min = Math.max(3, Math.ceil(subs.length / 2));
  return new Set([...counts].filter(([, n]) => n >= min).map(([name]) => name));
}

const withoutShared = (props: PropMetadata[], shared: Set<string>) =>
  props.filter(p => p.required || p.description || !shared.has(p.name));

const sharedNote = (shared: Set<string>) =>
  shared.size > 0
    ? `_Not repeated per sub-component — most also accept: ${[...shared].map(n => `\`${n}\``).join(', ')}._`
    : '';

/** Inline-code tool arguments, e.g. `{ component: 'Table', page: 2 }`. */
export const call = (args: Record<string, string | number>) =>
  `\`{ ${Object.entries(args)
    .map(([k, v]) => `${k}: ${typeof v === 'number' ? v : `'${v}'`}`)
    .join(', ')} }\``;

const formatVariantList = (c: ComponentMetadata) =>
  c.variants
    .map(v => {
      const def = v.defaultValue ? ` (default: \`${v.defaultValue}\`)` : '';
      const options =
        v.options.length > 0
          ? v.options.map(o => `\`${o}\``).join(', ')
          : '_dynamically generated_';
      return `- **${v.name}**: ${options}${def}`;
    })
    .join('\n');

const GUIDE_INLINE = 'best-practices';

/** The guide's Best practices up to its first subsection, and whether anything follows it. */
const bestPracticesList = (guide: NonNullable<ComponentMetadata['guide']>) => {
  const section = guide.sections.find(s => s.id === GUIDE_INLINE);
  if (!section) return;
  const [list = '', ...more] = section.markdown.split(/^### /m);
  return { list: list.trim(), hasMore: more.length > 0 };
};

function formatOverview(c: ComponentMetadata): string {
  const lines = [`# ${c.name}`];
  if (c.description) lines.push('', c.description);
  // When to use it and what to use instead: the guide's Do / Don't list, short enough to inline.
  // Its subsections (a Do / Don't pair with code) stay in `guide/best-practices`.
  const practices = c.guide && bestPracticesList(c.guide);
  if (practices) lines.push('', '## Best practices', '', practices.list);
  // A folder without a root component (CodeSnippet) exports only its parts.
  const exported =
    c.props.length === 0 && c.subComponents.length > 0
      ? `${c.subComponents
          .slice(0, 4)
          .map(x => x.name)
          .join(', ')}${c.subComponents.length > 4 ? ', …' : ''}`
      : c.name;
  lines.push('', `**Import:** \`import { ${exported} } from '${c.importPath}'\``);

  if (c.props.length > 0) {
    lines.push('', '## Props', '', formatPropsTable(c.props, { brief: true }));
  }

  if (c.variants.length > 0) lines.push('', '## Variants', '', formatVariantList(c));

  if (c.subComponents.length > 0) {
    lines.push('', `## Sub-components (${c.subComponents.length})`, '');
    if (c.subComponents.some(s => s.description)) {
      for (const s of c.subComponents) {
        lines.push(`- **${s.name}**${s.description ? ` — ${oneLine(s.description)}` : ''}`);
      }
    } else {
      lines.push(c.subComponents.map(s => s.name).join(', '));
    }
    lines.push(
      '',
      `Props of one: \`get_component\` ${call({ component: c.name, section: c.subComponents[0]?.name ?? '' })}; all: section \`'subcomponents'\`.`,
    );
  }

  const entries = exampleEntries(c);
  if (entries.length > 0) {
    lines.push('', `## Examples (${entries.length})`, '');
    for (const { key, example } of entries) {
      lines.push(
        `- \`${key}\`${example.description ? ` — ${oneLine(example.description, 120)}` : ''}`,
      );
    }
    lines.push(
      '',
      `Code: \`get_example\` ${call({ component: c.name, example: entries[0]?.key ?? '' })}; all code: section \`'examples'\`.`,
    );
  }

  if (c.guide) {
    const rest = c.guide.sections.filter(
      s => s.id !== GUIDE_INLINE || bestPracticesList(c.guide!)?.hasMore,
    );
    const pairs = rest.filter(s => s.markdown.includes('**Do:**')).map(s => `\`guide/${s.id}\``);
    lines.push(
      '',
      '## Guide',
      '',
      `${rest.map(s => `\`guide/${s.id}\``).join(', ')}.${pairs.length > 0 ? ` Do / Don't pairs with paste-ready code: ${pairs.join(', ')}.` : ''}`,
      '',
      `Read: \`get_component\` ${call({ component: c.name, section: 'guide' })} (all) or ${call({ component: c.name, section: `guide/${rest[0]?.id ?? GUIDE_INLINE}` })}.`,
    );
  }

  if (c.docs && c.docs.length > 0) {
    lines.push('', '## Usage docs', '');
    for (const d of c.docs) {
      lines.push(`- \`docs/${d.name}\` (${Math.round(d.markdown.length / 1000)}k chars)`);
    }
    lines.push(
      '',
      `Read: \`get_component\` ${call({ component: c.name, section: `docs/${c.docs[0]?.name}` })}.`,
    );
  }

  return lines.join('\n');
}

function formatSubComponent(c: ComponentMetadata, sub: SubComponentMetadata): string {
  const shared = sharedProps(c.subComponents);
  const lines = [`# ${c.name} › ${sub.name}`];
  if (sub.description) lines.push('', sub.description);
  lines.push('', `**Import:** \`import { ${sub.name} } from '${c.importPath}'\``);
  const props = withoutShared(sub.props, shared);
  lines.push('', props.length > 0 ? formatPropsTable(props) : '_No own props._');
  const note = sharedNote(shared);
  if (note) lines.push('', note);
  const usedIn = exampleEntries(c)
    .filter(({ example }) => new RegExp(`<${sub.name}\\b`).test(example.code))
    .map(({ key }) => `\`${key}\``);
  if (usedIn.length > 0) {
    lines.push(
      '',
      `Used in examples (\`get_example\`): ${usedIn.slice(0, 10).join(', ')}${usedIn.length > 10 ? ', …' : ''}`,
    );
  }
  return lines.join('\n');
}

function formatSubComponents(c: ComponentMetadata): string {
  const shared = sharedProps(c.subComponents);
  const lines = [`# ${c.name} — sub-components`];
  const note = sharedNote(shared);
  if (note) lines.push('', note);
  for (const sub of c.subComponents) {
    const props = withoutShared(sub.props, shared);
    lines.push('', `### ${sub.name}`);
    if (sub.description) lines.push('', sub.description);
    lines.push('', props.length > 0 ? formatPropsTable(props) : '_No own props._');
  }
  return lines.join('\n');
}

/** A composition's story comes with the files beside it. */
export type Example = ExampleMetadata & Partial<Pick<CompositionMetadata, 'files'>>;

export const formatExample = (key: string, example: Example) =>
  [
    `### ${key}`,
    ...(example.description ? ['', example.description] : []),
    '',
    '```tsx',
    example.code,
    '```',
    ...(example.files ?? []).map(
      ({ path, code }) =>
        `\n### ${path}\n\n\`\`\`${path.slice(path.lastIndexOf('.') + 1)}\n${code}\n\`\`\``,
    ),
  ].join('\n');

function formatExamples(c: ComponentMetadata): string {
  return [
    `# ${c.name} — examples`,
    ...exampleEntries(c).map(({ key, example }) => `\n${formatExample(key, example)}`),
  ].join('\n');
}

function formatGuide(c: ComponentMetadata, id?: string): string | undefined {
  if (!c.guide) return undefined;
  if (!id) return `# ${c.name} — guide\n\n${c.guide.markdown}`;
  const section = c.guide.sections.find(s => s.id === id);
  return section && `# ${c.name} — ${section.heading}\n\n${section.markdown}`;
}

function formatProps(c: ComponentMetadata): string {
  return [
    `# ${c.name} — props`,
    '',
    c.props.length > 0 ? formatPropsTable(c.props) : '_No props._',
    ...(c.variants.length > 0 ? ['', '## Variants', '', formatVariantList(c)] : []),
  ].join('\n');
}

export function componentSections(c: ComponentMetadata): string[] {
  return [
    'props',
    ...(c.subComponents.length > 0 ? ['subcomponents'] : []),
    ...(c.examples.length > 0 ? ['examples'] : []),
    ...(c.guide ? ['guide', ...c.guide.sections.map(s => `guide/${s.id}`)] : []),
    ...(c.docs ?? []).map(d => `docs/${d.name}`),
    ...c.subComponents.map(s => s.name),
  ];
}

export interface FormatComponentOptions {
  section?: string;
  page?: number;
  /** Appended to the overview and to a sub-component's section, e.g. related guidelines. */
  related?: string;
  /** Last line of every response: where the metadata came from. */
  source?: string;
}

/**
 * `get_component` text: a compact overview by default, or one section in full
 * (`props`, `subcomponents`, `examples`, `guide`, `guide/<section>`, `docs/<Name>`, or a
 * sub-component name), paginated.
 */
export function formatComponent(
  c: ComponentMetadata,
  options: FormatComponentOptions = {},
): string {
  const { section, page = 1, related = '', source } = options;
  const s = section?.trim().toLowerCase();
  let body: string | undefined;

  if (!s || s === 'overview') body = formatOverview(c) + related;
  else if (s === 'props' || s === 'variants') body = formatProps(c);
  else if (s === 'subcomponents' || s === 'sub-components') body = formatSubComponents(c);
  else if (s === 'examples') body = formatExamples(c);
  else if (s === 'guide') body = formatGuide(c);
  else if (s.startsWith('guide/')) body = formatGuide(c, s.slice(6));
  else if (s.startsWith('docs/')) {
    const doc = c.docs?.find(d => d.name.toLowerCase() === s.slice(5));
    if (doc) body = doc.markdown;
  } else {
    const sub = c.subComponents.find(x => x.name.toLowerCase() === s);
    if (sub) body = formatSubComponent(c, sub) + related;
  }

  if (body === undefined) {
    return `Section "${section}" not found in ${c.name}.\n\nAvailable sections: ${componentSections(c).join(', ')}`;
  }

  const text = paginate(body, page, next =>
    call({ component: c.name, ...(section && { section }), page: next }),
  );
  const footer = s
    ? ''
    : `\n\n---\nMore: \`get_component\` with section ${componentSections(c)
        .slice(0, 4)
        .map(x => `\`'${x}'\``)
        .join(', ')}${c.subComponents.length > 0 ? ' or a sub-component name' : ''}.`;
  return `${text}${footer}${source ? `\n\n_${source}_` : ''}`;
}

/**
 * `get_component` text for a component, or for a sub-component name (`PageHeader`,
 * `TableActionBar`) as its section of the owner; both carry the owner's related guidelines.
 * `undefined` when neither matches.
 */
export function getComponentText(
  metadata: DesignSystemMetadata,
  name: string,
  options: Omit<FormatComponentOptions, 'related'> & { guidelines?: GuidelinesMetadata } = {},
): string | undefined {
  const { guidelines, ...format } = options;
  const component = getComponent(metadata, name);
  const owner = component ? undefined : findSubComponentOwner(metadata, name);
  const target = component ?? owner?.component;
  if (!target) return undefined;
  const related = guidelines ? formatRelatedGuidelines(relatedGuidelines(guidelines, target)) : '';
  return formatComponent(target, {
    ...format,
    section: owner?.sub.name ?? format.section,
    related,
  });
}
