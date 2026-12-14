import { describe, expect, it } from '@rstest/core';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { AttributeCatalog } from '@wallarm-org/mcp-core';
import { attributeCatalogSchema } from '@wallarm-org/mcp-core';
import { findCatalogProblems } from '../parse-attributes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CATALOG_PATH = path.resolve(__dirname, '../../../src/guidelines/attributes.json');

const api = { names: new Set(['Badge', 'Tag']), internal: new Set(['BulkBar']) };
const COLORS = ['green', 'gray', 'red'];

const attribute = (
  overrides: Partial<AttributeCatalog['attributes'][number]> = {},
): AttributeCatalog['attributes'][number] => ({
  id: 'status',
  group: 'Classification',
  name: 'Status',
  aliases: ['state'],
  cell: "<Badge variant='dotted'>{label}</Badge>",
  width: { min: 140, size: 140, max: 140 },
  grow: 'fixed',
  ...overrides,
});

const status = (label: string, replaces: string[] = [], color = 'green') => ({
  label,
  color,
  mark: 'dot' as const,
  meaning: 'Works.',
  replaces,
});

const problems = (catalog: Partial<AttributeCatalog>) =>
  findCatalogProblems({ attributes: [], statuses: [], ...catalog }, api, COLORS);

describe('findCatalogProblems', () => {
  it('accepts a well-formed catalog', () => {
    expect(problems({ attributes: [attribute()], statuses: [status('Active')] })).toEqual([]);
  });

  it('reports a name or alias that two attributes share', () => {
    const result = problems({
      attributes: [attribute(), attribute({ id: 'state', name: 'State', aliases: [] })],
    });
    expect(result).toEqual(['attribute "state": "state" already names attribute "status"']);
  });

  it('reports widths out of order and a fixed column with a range', () => {
    expect(
      problems({ attributes: [attribute({ width: { min: 200, size: 140, max: 140 } })] }),
    ).toEqual([
      'attribute "status": width must be min <= size <= max (200, 140, 140)',
      'attribute "status": a fixed column has one width (min = size = max)',
    ]);
  });

  it('reports a cell that renders an unknown or internal component', () => {
    expect(problems({ attributes: [attribute({ cell: '<Pill /><BulkBar />' })] })).toEqual([
      'attribute "status": cell renders unknown <Pill>',
      'attribute "status": cell renders internal <BulkBar>',
    ]);
  });

  it('reports a status color Badge does not have', () => {
    expect(problems({ statuses: [status('Active', [], 'mint')] })).toEqual([
      'status "Active": "mint" is not a Badge color',
    ]);
  });

  it('reports a replaced word that is a status of its own', () => {
    expect(problems({ statuses: [status('Active', ['Enabled']), status('Enabled')] })).toEqual([
      'status "Active": replaces "Enabled", which is a word of its own',
    ]);
  });
});

describe('attributes.json', () => {
  const catalog = attributeCatalogSchema.parse(JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf-8')));

  it('has one growing master cell width and a status with a vocabulary', () => {
    expect(catalog.attributes.find(a => a.id === 'status')?.grow).toBe('fixed');
    expect(catalog.statuses.map(s => s.label)).toContain('Needs attention');
  });

  it('lets only master cells and the description grow', () => {
    const growing = catalog.attributes.filter(a => a.grow === 'grow');
    expect(growing.map(a => a.group).filter(g => g !== 'Master cell' && g !== 'Text')).toEqual([]);
  });

  it('gives exactly one status an icon instead of the dot', () => {
    expect(catalog.statuses.filter(s => s.mark === 'icon').map(s => s.label)).toEqual([
      'Needs attention',
    ]);
  });
});
