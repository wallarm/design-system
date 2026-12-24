import type { BehaviorsMetadata, PrimitiveDoc } from '@wallarm-org/mcp-core';

import { paginate } from './format';
import {
  DATA_SCHEMAS,
  type DataSchemaName,
  resultName,
  searchPrimitives,
} from './search-primitive';

export const PRIMITIVE_SECTIONS = [
  'parts',
  'options',
  'api',
  'agent',
  'example',
  'schema',
] as const;
export type PrimitiveSection = (typeof PRIMITIVE_SECTIONS)[number];

const code = (s: string) => `\`${s}\``;

const sections: Record<Exclude<PrimitiveSection, 'schema'>, (p: PrimitiveDoc) => string> = {
  parts: p =>
    p.parts
      .map(part =>
        [
          `- ${code(part.component || part.slot)}: \`data-slot="${part.dataSlot}"\``,
          part.role && `role ${code(part.role)}`,
          part.states.length > 0 && `states ${part.states.map(code).join(', ')}`,
          part.vars.length > 0 && `vars ${part.vars.map(code).join(', ')}`,
        ]
          .filter(Boolean)
          .join('; '),
      )
      .join('\n'),
  options: p =>
    p.options
      .map(
        o => `- ${code(o.name)}${o.kind ? ` (${code(o.kind)})` : ''}${o.doc ? `: ${o.doc}` : ''}`,
      )
      .join('\n'),
  api: p =>
    [
      ...p.api.map(a => `- ${code(a.name)}${a.doc ? `: ${a.doc}` : ''}`),
      p.reasons.length > 0 && `\nReasons: ${p.reasons.map(code).join(', ')}.`,
    ]
      .filter(Boolean)
      .join('\n'),
  agent: p =>
    p.agent
      ? [
          `Actions: ${p.agent.actions.map(code).join(', ') || 'none'}.`,
          p.agent.closed && 'Its value is always one of its items.',
          p.agent.reveals &&
            'Its closed items hide other components, which the agent can open first.',
          p.agent.secret && 'Its value is redacted from snapshots.',
        ]
          .filter(Boolean)
          .join(' ')
      : 'Not exposed to the agent bridge.',
  example: p => (p.example ? `\`\`\`tsx\n${p.example}\n\`\`\`` : 'No example.'),
};

const TITLES: Record<keyof typeof sections, string> = {
  parts: 'Parts',
  options: 'Options',
  api: 'API',
  agent: 'Agent',
  example: 'Example',
};

function formatPrimitive(p: PrimitiveDoc, section?: string): string {
  const components = p.parts.map(part => part.component).filter(Boolean);
  const header = [
    `# ${p.name}`,
    p.summary,
    `Stability: ${p.stability}.`,
    [
      '```ts',
      `import { ${p.name} } from '@wallarm-org/behaviors';`,
      components.length > 0 &&
        `import { ${components.join(', ')} } from '@wallarm-org/behaviors/react';`,
      '```',
    ]
      .filter(Boolean)
      .join('\n'),
  ].join('\n\n');
  if (section === 'schema') {
    return `\`${p.name}\` has no schema section. Schemas: ${Object.keys(DATA_SCHEMAS)
      .map(code)
      .join(', ')} (\`get_primitive({ name: 'list-data', section: 'schema' })\`).`;
  }
  if (section) {
    const key = section.toLowerCase() as keyof typeof sections;
    if (!(key in sections)) {
      return `Section "${section}" not found. Sections: ${PRIMITIVE_SECTIONS.map(code).join(', ')}.`;
    }
    return `# ${p.name}: ${TITLES[key]}\n\n${sections[key](p)}`;
  }
  return [
    header,
    ...(Object.keys(sections) as (keyof typeof sections)[])
      .filter(k => k !== 'example' || p.example)
      .map(k => `## ${TITLES[k]}\n\n${sections[k](p)}`),
  ].join('\n\n');
}

/** `get_primitive`: a primitive's overview or one section; `list-data` / `menu-data` return their JSON Schema. */
export function getPrimitiveText(
  metadata: BehaviorsMetadata,
  name: string,
  section?: string,
  page = 1,
): string {
  const key = name.trim().toLowerCase();
  const next = (n: number) =>
    `\`{ name: '${name}'${section ? `, section: '${section}'` : ''}, page: ${n} }\``;
  if (key in DATA_SCHEMAS) {
    const schema = metadata.schemas[DATA_SCHEMAS[key as DataSchemaName].key];
    return paginate(
      `# ${key}\n\n${DATA_SCHEMAS[key as DataSchemaName].summary}\n\n\`\`\`json\n${JSON.stringify(schema, null, 2)}\n\`\`\``,
      page,
      next,
    );
  }
  const primitive = metadata.primitives.find(p => p.name.toLowerCase() === key);
  if (!primitive) {
    const close = searchPrimitives(metadata, name).slice(0, 3);
    const hint = close.length > 0 ? `\n\nDid you mean: ${close.map(resultName).join(', ')}?` : '';
    return `Primitive "${name}" not found.${hint}`;
  }
  return paginate(formatPrimitive(primitive, section), page, next);
}
