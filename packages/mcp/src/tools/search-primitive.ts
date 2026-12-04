import type { BehaviorsMetadata } from '@wallarm-org/mcp-core';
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
}

/**
 * Word-based search over primitive names (60), part component names (50) and summaries (40),
 * plus the two data schemas. An exact name scores 100.
 */
export function searchPrimitives(metadata: BehaviorsMetadata, query: string): PrimitiveResult[] {
  const qw = words(query);
  const entries = [
    ...metadata.primitives.map(p => ({
      name: p.name,
      summary: p.summary,
      parts: p.parts.flatMap(part => words(part.component)),
    })),
    ...Object.entries(DATA_SCHEMAS).map(([name, s]) => ({ name, summary: s.summary, parts: [] })),
  ];
  return entries
    .map(({ name, summary, parts }) => {
      const exact = words(name).join(' ') === qw.join(' ');
      const score = exact
        ? 100
        : Math.round(
            Math.max(
              60 * coverage(qw, words(name)),
              50 * coverage(qw, parts),
              40 * coverage(qw, words(summary)),
            ),
          );
      return { name, summary, score };
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score);
}
