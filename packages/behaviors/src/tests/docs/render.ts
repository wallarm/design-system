// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From `apps/docs/lib/page-markdown.ts`: a page as Markdown for agents and for the copy the
// package ships, every table written out as a list (`rowList`, `firstSentence`). Ours: the pages
// come from the docs model (`model.ts`), not from MDX, and the page skeleton is fixed: summary,
// import line, parts with their states and variables, options, api, reasons, agent, example.
import type { BehaviorDoc, BehaviorsMetadata, PrimitiveDoc } from './model';

const PACKAGE = '@wallarm-org/behaviors';

type Row = { name: string; type?: string; text?: string };

const rowList = (rows: Row[]) =>
  rows
    .map(
      row =>
        `- \`${row.name}\`${row.type ? ` (\`${row.type}\`)` : ''}${row.text ? `: ${row.text}` : ''}`,
    )
    .join('\n');

const SUMMARY = 100;

// A short description, or a long one's first sentence. Ours: at most `SUMMARY` characters, cut
// between words and never inside a code span, so `llms.txt` has room for every page.
const firstSentence = (text: string) => {
  const first = text.length <= SUMMARY ? text : (text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text);
  if (first.length <= SUMMARY) return first;
  let cut = first.slice(0, SUMMARY).replace(/\s+\S*$/, '');
  if (cut.split('`').length % 2 === 0) cut = cut.slice(0, cut.lastIndexOf('`'));
  return `${cut.replace(/[\s,;:(–—-]+$/, '')}…`;
};

const codes = (names: string[]) => names.map(name => `\`${name}\``).join(', ');

const section = (title: string, body: string) => (body ? `## ${title}\n\n${body}\n` : '');

const fence = (lang: string, body: string) => `\`\`\`${lang}\n${body}\n\`\`\``;

/** `primitives/<name>.md`. */
export function renderPrimitive(p: PrimitiveDoc): string {
  const components = p.parts.map(part => part.component).filter(Boolean);
  const imports = [
    `import { ${p.name} } from '${PACKAGE}';`,
    ...(components.length ? [`import { ${components.join(', ')} } from '${PACKAGE}/react';`] : []),
  ];
  const parts = p.parts
    .map(part => {
      const facts = [
        `\`data-slot="${part.dataSlot}"\``,
        part.role ? `role \`${part.role}\`` : '',
        part.states.length ? `states ${codes(part.states)}` : '',
        part.vars.length ? `variables ${codes(part.vars)}` : '',
      ].filter(Boolean);
      return `- ${part.component ? `\`${part.component}\`` : `slot \`${part.slot}\``}: ${facts.join('; ')}`;
    })
    .join('\n');
  const agent = p.agent
    ? [
        p.agent.actions.length ? `Actions: ${codes(p.agent.actions)}.` : 'No actions of its own.',
        p.agent.closed ? 'Its value is always one of its items.' : '',
        p.agent.reveals
          ? 'Its closed items hide other components, which the agent can open first.'
          : '',
        p.agent.secret ? 'Its value never reaches the agent.' : '',
      ]
        .filter(Boolean)
        .join(' ')
    : '';
  return [
    `# ${p.name}\n`,
    `${p.summary}\n`,
    `Stability: ${p.stability}.\n`,
    `${fence('ts', imports.join('\n'))}\n`,
    section('Parts', parts),
    section('Options', rowList(p.options.map(o => ({ name: o.name, type: o.kind, text: o.doc })))),
    section('API', rowList(p.api.map(a => ({ name: a.name, text: a.doc })))),
    section('Reasons', p.reasons.length ? `${codes(p.reasons)}.` : ''),
    section('Agent', agent),
    section('Example', p.example ? fence('tsx', p.example) : ''),
  ]
    .filter(Boolean)
    .join('\n');
}

/** `behaviors/<name>.md`. */
export function renderBehavior(b: BehaviorDoc): string {
  const entries = [...new Set(b.exports.map(e => e.entry))];
  const imports = entries.map(entry => {
    const names = b.exports.filter(e => e.entry === entry).map(e => e.name);
    const from = entry === '.' ? PACKAGE : `${PACKAGE}/${entry.slice(2)}`;
    return `import { ${names.join(', ')} } from '${from}';`;
  });
  const exports = b.exports
    .map(e =>
      [
        `### \`${e.name}\`${e.stability === 'experimental' ? ' (experimental)' : ''}\n`,
        `${fence('ts', e.signature)}\n`,
        e.doc ? `${e.doc}\n` : '',
        e.members ? `${rowList(e.members.map(m => ({ name: m.signature, text: m.doc })))}\n` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n');
  return [
    `# ${b.name}\n`,
    `${b.summary}\n`,
    `Source: \`${b.file}\`.\n`,
    `${fence('ts', imports.join('\n'))}\n`,
    section('Exports', exports.trimEnd()),
  ]
    .filter(Boolean)
    .join('\n');
}

/** `llms.txt`: what the package is and a line per page, under 30 000 bytes. */
export function renderLlms(meta: BehaviorsMetadata): string {
  const line = (path: string, name: string, summary: string) =>
    `- [${name}](${path}): ${firstSentence(summary)}`;
  return [
    `# ${PACKAGE}\n`,
    `> Headless behaviors for the Wallarm Design System: primitives (state, keyboard, ARIA, data attributes) with unstyled React parts, and the behaviors they are built from. Style the parts with the design system's recipes (\`@wallarm-org/design-system/recipes\`).\n`,
    'Start with [README.md](README.md). The skill that builds a component on this package: [wallarm-ui](../skills/wallarm-ui/SKILL.md). The change reasons every primitive shares: [reasons.md](reasons.md). Everything below as JSON: `dist/metadata/behaviors.json`.\n',
    section(
      'Primitives',
      meta.primitives.map(p => line(`primitives/${p.name}.md`, p.name, p.summary)).join('\n'),
    ),
    section(
      'Behaviors',
      meta.behaviors.map(b => line(`behaviors/${b.name}.md`, b.name, b.summary)).join('\n'),
    ),
    section(
      'Guides',
      meta.guides.map(g => line(`guides/${g.topic}.md`, g.title, g.text)).join('\n'),
    ),
  ]
    .filter(Boolean)
    .join('\n');
}

/** `README.md` of `docs/`. */
export function renderReadme(meta: BehaviorsMetadata): string {
  return [
    `# ${PACKAGE} docs\n`,
    'Generated from the source by `scripts/docs.ts`; do not edit.\n',
    '- [llms.txt](llms.txt): one line per page, the place to start.',
    '- [The wallarm-ui skill](../skills/wallarm-ui/SKILL.md): build a component the design system lacks on these primitives and the design system recipes, make it agent-ready and check it.',
    '- [reasons.md](reasons.md): every change reason, its events and the primitives that report it.',
    '- `../dist/metadata/behaviors.json`: every page as data (the MCP server reads it).\n',
    section(
      'Primitives',
      meta.primitives.map(p => `- [${p.name}](primitives/${p.name}.md)`).join('\n'),
    ),
    section(
      'Behaviors',
      meta.behaviors.map(b => `- [${b.name}](behaviors/${b.name}.md)`).join('\n'),
    ),
    section('Guides', meta.guides.map(g => `- [${g.title}](guides/${g.topic}.md)`).join('\n')),
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * `reasons.md`: every reason a change reports (`details.reason`), the DOM events it carries and the
 * primitives that report it, so a primitive of your own reuses one before naming its own.
 */
export function renderReasons(
  meta: BehaviorsMetadata,
  events: Readonly<Record<string, readonly string[]>>,
): string {
  const rows = Object.keys(events)
    .sort()
    .map(reason => {
      const carried = events[reason]?.length ? ` (${codes([...(events[reason] ?? [])])})` : '';
      const by = meta.primitives
        .filter(p => p.reasons.includes(reason))
        .map(p => `[${p.name}](primitives/${p.name}.md)`);
      return `- \`${reason}\`${carried}: ${by.length ? by.join(', ') : 'behaviors only'}`;
    });
  return [
    '# Change reasons\n',
    "Every `details.reason` a change reports, the DOM events its `details.event` can be, and the primitives that report it. A primitive of your own reuses one of these when it means the same; when none fits, declare yours in the callback's named union with a one-line comment ([Patterns: reasons the vocabulary lacks](../skills/wallarm-ui/references/patterns.md#reasons-the-vocabulary-lacks)). No events: it never carries one.\n",
    rows.join('\n'),
    '',
  ].join('\n');
}
