import type { Attribute, GuidelinesMetadata, StatusWord } from '@wallarm-org/mcp-core';

export const ATTRIBUTE_GUIDELINE = 'patterns/attribute-display';
export const PLACEMENT_GUIDELINE = 'patterns/attributes-outside-tables';

const norm = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9#]+/g, ' ')
    .trim();

const words = (text: string) => norm(text).split(' ').filter(Boolean);

/** Whole-word containment: "ip" is in "client ip", not in "description". */
const within = (text: string, part: string) => ` ${text} `.includes(` ${part} `);

/**
 * 100 an exact key, name or alias; 60 plus the length of the longest key the query contains or
 * is contained in (the more specific wins: "unique" beats "ip" for "Unique IPs"); else 10 a shared word.
 */
const score = (attribute: Attribute, query: string): number => {
  const q = norm(query);
  if (!q) return 0;
  const keys = [attribute.id, attribute.name, ...attribute.aliases].map(norm);
  if (keys.includes(q)) return 100;
  const contained = keys.filter(k => within(q, k) || within(k, q));
  if (contained.length > 0) return 60 + Math.max(...contained.map(k => Math.min(k.length, 30)));
  const queryWords = new Set(words(query));
  const shared = new Set(keys.flatMap(k => k.split(' ')).filter(w => queryWords.has(w)));
  return shared.size * 10;
};

/** Attributes matching a column name ("Last seen", "created by", "risk"), best first. */
export function findAttributes(attributes: Attribute[], query: string, limit = 3): Attribute[] {
  return attributes
    .map(attribute => ({ attribute, score: score(attribute, query) }))
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(r => r.attribute);
}

const GROW_TEXT: Record<Attribute['grow'], string> = {
  fixed: 'fixed: one width',
  content: 'by content: never grows on its own',
  grow: 'grows: takes the leftover width up to its maximum',
};

const statusLine = (s: StatusWord) =>
  `- **${s.label}** (${s.color}${s.mark === 'icon' ? ', an icon instead of the dot' : ''}): ${s.meaning}${s.replaces.length > 0 ? ` Not: ${s.replaces.join(', ')}.` : ''}`;

const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' ');

/** The value outside a table: an `Attribute` row, a card, a page header. */
const placeLine = (attribute: Attribute): string => {
  if (attribute.tableOnly) return '- Outside a table: not shown. It belongs to a table row.';
  if (attribute.detail) {
    return join(
      `- Outside a table (\`Attribute\` row, card): \`${attribute.detail}\`.`,
      attribute.detailNote,
    );
  }
  return '- Outside a table (`Attribute` row, card): the same component, without the truncation classes; the label comes from `AttributeLabel`.';
};

const editLine = (attribute: Attribute): string =>
  attribute.edit
    ? join(
        attribute.edit === 'Switch'
          ? '- Edited in place with `Switch`.'
          : `- Edited in place with \`InlineEdit\` and \`${attribute.edit.replace(' multiple', '')}\`${attribute.edit.endsWith('multiple') ? ' (`multiple`)' : ''} inside \`AttributeValue\`.`,
        attribute.editNote,
      )
    : '- Never edited in place: the system sets it.';

export function formatAttribute(attribute: Attribute, statuses: StatusWord[] = []): string {
  const { min, size, max } = attribute.width;
  const lines = [
    `## ${attribute.name} (\`${attribute.id}\`)`,
    `\`\`\`tsx\n${attribute.cell}\n\`\`\``,
    `- Column: \`size: ${size}, minSize: ${min}, maxSize: ${max}\`; ${GROW_TEXT[attribute.grow]}.`,
    ...(attribute.align ? ['- Aligned right.'] : []),
    ...(attribute.many ? [`- Several values: ${attribute.many}`] : []),
    "- No value or not applicable: `'—'` (em dash).",
    ...(attribute.note ? [`- ${attribute.note}`] : []),
    placeLine(attribute),
    editLine(attribute),
    `- Also called: ${attribute.aliases.join(', ')}.`,
  ];
  if (attribute.id === 'status' && statuses.length > 0) {
    lines.push('', 'Status vocabulary: use these words and colors.', ...statuses.map(statusLine));
  }
  return lines.join('\n');
}

export function formatAttributeList(attributes: Attribute[]): string {
  const groups = new Map<string, Attribute[]>();
  for (const attribute of attributes) {
    groups.set(attribute.group, [...(groups.get(attribute.group) ?? []), attribute]);
  }
  return [...groups]
    .map(([group, list]) => `**${group}**: ${list.map(a => `${a.name} (\`${a.id}\`)`).join(', ')}`)
    .join('\n');
}

const FOOTER = `\n\n---\nRules for the whole table (widths, empty values, the calm-table check): \`get_guideline({ slug: '${ATTRIBUTE_GUIDELINE}' })\`. Outside a table (rows, cards, page headers, editing in place): \`get_guideline({ slug: '${PLACEMENT_GUIDELINE}' })\`.`;

/**
 * The cell for an attribute. No query lists the catalog; an unknown attribute gets the closest
 * matches, or the steps for choosing a cell when the catalog has none.
 */
export function getAttributeDisplayText(guidelines: GuidelinesMetadata, query?: string): string {
  const attributes = guidelines.attributes ?? [];
  const statuses = guidelines.statuses ?? [];
  if (attributes.length === 0) {
    return 'The attribute catalog is not available: this @wallarm-org/design-system version ships none. Read `patterns/entity-table` with `get_guideline` instead.';
  }
  if (!query?.trim()) {
    return `One attribute, one look. Pass a column name to get its cell.\n\n${formatAttributeList(attributes)}${FOOTER}`;
  }
  const matches = findAttributes(attributes, query);
  if (matches.length === 0) {
    return `No attribute matches "${query}". Do not invent a new look: follow "Not in the catalog" in \`get_guideline({ slug: '${ATTRIBUTE_GUIDELINE}', section: 'rules' })\`, which leads to the closest existing cell.\n\nThe catalog:\n\n${formatAttributeList(attributes)}`;
  }
  const [best, ...rest] = matches;
  const others =
    rest.length > 0
      ? `\n\nAlso close: ${rest.map(a => `${a.name} (\`${a.id}\`)`).join(', ')}.`
      : '';
  return `${best ? formatAttribute(best, statuses) : ''}${others}${FOOTER}`;
}
