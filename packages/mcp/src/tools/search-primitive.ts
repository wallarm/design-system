import type { BehaviorsMetadata } from '@wallarm-org/mcp-core';

import { oneLine } from './format';
import { coverage, words } from './search-component';

/** The data shapes `get_primitive` serves as JSON Schema (`section: 'schema'`). */
export const DATA_SCHEMAS = {
  'list-data': {
    key: 'listData',
    summary:
      'JSON Schema of `ListData`: a listbox, select or combobox list as data, for `ListItems`.',
  },
  'menu-data': {
    key: 'menuData',
    summary: 'JSON Schema of `MenuData`: a menu as data, for `MenuItems`.',
  },
} as const;

export type DataSchemaName = keyof typeof DATA_SCHEMAS;

export interface PrimitiveResult {
  name: string;
  summary: string;
  score: number;
  /** Set on a behavior, which `get_behavior` describes; the rest are for `get_primitive`. */
  kind?: 'behavior';
}

/** A result's name in a list, with the tool to call when it isn't `get_primitive`. */
export const resultName = ({ name, kind }: PrimitiveResult) =>
  kind ? `\`${name}\` (get_behavior)` : name;

/**
 * Word-based search over the names of primitives and behaviors (60), of the part components or
 * exports they come with (50) and summaries (40), plus the two data schemas. An exact name scores
 * 100; on a tie primitives come first.
 */
export function searchPrimitives(metadata: BehaviorsMetadata, query: string): PrimitiveResult[] {
  const qw = words(query);
  const entries = [
    ...metadata.primitives.map(p => ({
      name: p.name,
      summary: p.summary,
      parts: [p.parts.flatMap(part => words(part.component))],
      kind: undefined,
    })),
    ...Object.entries(DATA_SCHEMAS).map(([name, s]) => ({
      name,
      summary: s.summary,
      parts: [],
      kind: undefined,
    })),
    ...metadata.behaviors.map(b => ({
      name: b.name,
      summary: oneLine(b.summary),
      // One export at a time: a module with many covers any words.
      parts: b.exports.map(e => words(e.name)),
      kind: 'behavior' as const,
    })),
  ];
  return entries
    .map(({ name, summary, parts, kind }) => {
      const exact = words(name).join(' ') === qw.join(' ');
      const score = exact
        ? 100
        : Math.round(
            Math.max(
              60 * coverage(qw, words(name)),
              ...parts.map(part => 50 * coverage(qw, part)),
              40 * coverage(qw, words(summary)),
            ),
          );
      return { name, summary, score, ...(kind && { kind }) };
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score);
}
