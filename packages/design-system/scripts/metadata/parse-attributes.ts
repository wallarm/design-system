import fs from 'fs';

import type { AttributeCatalog } from '@wallarm-org/mcp-core';
import { attributeCatalogSchema } from '@wallarm-org/mcp-core';

import type { PublicApi } from './internal.js';

const KEBAB = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/** Problems of a parsed catalog: duplicate keys, widths out of order, cells naming unknown components. */
export const findCatalogProblems = (
  catalog: AttributeCatalog,
  api: Pick<PublicApi, 'names' | 'internal'>,
  badgeColors: readonly string[],
): string[] => {
  const problems: string[] = [];
  const seen = new Map<string, string>();
  for (const attribute of catalog.attributes) {
    const at = `attribute "${attribute.id}"`;
    if (!KEBAB.test(attribute.id)) problems.push(`${at}: id must be kebab-case`);
    for (const key of [attribute.id, attribute.name, ...attribute.aliases]) {
      const k = key.toLowerCase();
      const owner = seen.get(k);
      if (owner && owner !== attribute.id) {
        problems.push(`${at}: "${key}" already names attribute "${owner}"`);
      }
      seen.set(k, attribute.id);
    }
    const { min, size, max } = attribute.width;
    if (!(min <= size && size <= max)) {
      problems.push(`${at}: width must be min <= size <= max (${min}, ${size}, ${max})`);
    }
    if (attribute.grow === 'fixed' && !(min === size && size === max)) {
      problems.push(`${at}: a fixed column has one width (min = size = max)`);
    }
    if (attribute.tableOnly && (attribute.detail || attribute.edit)) {
      problems.push(`${at}: a table-only attribute has no detail and no editor`);
    }
    const editor = attribute.edit?.split(' ')[0];
    if (editor && !api.names.has(editor)) problems.push(`${at}: unknown editor <${editor}>`);
    const jsx = `${attribute.cell}${attribute.detail ?? ''}`;
    for (const [, tag = ''] of jsx.matchAll(/<([A-Z][\w$]*)/g)) {
      if (api.internal.has(tag)) problems.push(`${at}: cell renders internal <${tag}>`);
      else if (!api.names.has(tag)) problems.push(`${at}: cell renders unknown <${tag}>`);
    }
  }
  const labels = new Set<string>();
  for (const status of catalog.statuses) {
    const at = `status "${status.label}"`;
    if (labels.has(status.label.toLowerCase())) problems.push(`${at}: listed twice`);
    labels.add(status.label.toLowerCase());
    if (!badgeColors.includes(status.color)) {
      problems.push(`${at}: "${status.color}" is not a Badge color`);
    }
  }
  for (const status of catalog.statuses) {
    for (const word of status.replaces) {
      if (labels.has(word.toLowerCase())) {
        problems.push(`status "${status.label}": replaces "${word}", which is a word of its own`);
      }
    }
  }
  return problems;
};

/** Read and validate `src/guidelines/attributes.json`; throws one error listing every problem. */
export const parseAttributeCatalog = ({
  file,
  api,
  badgeColors,
}: {
  file: string;
  api: Pick<PublicApi, 'names' | 'internal'>;
  badgeColors: readonly string[];
}): AttributeCatalog => {
  const result = attributeCatalogSchema.safeParse(JSON.parse(fs.readFileSync(file, 'utf-8')));
  if (!result.success) {
    throw new Error(`attributes.json: ${result.error.message}`);
  }
  const problems = findCatalogProblems(result.data, api, badgeColors);
  if (problems.length > 0) {
    throw new Error(
      `Attribute catalog validation failed:\n${problems.map(p => `  attributes.json: ${p}`).join('\n')}`,
    );
  }
  return result.data;
};
