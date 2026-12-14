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

  it('checks the look outside a table and the editor', () => {
    expect(
      problems({
        attributes: [attribute({ detail: '<Pill />', edit: 'InlineEditInput', tableOnly: true })],
      }),
    ).toEqual([
      'attribute "status": a table-only attribute has no detail and no editor',
      'attribute "status": unknown editor <InlineEditInput>',
      'attribute "status": cell renders unknown <Pill>',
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

// The Catalog and Statuses stories of the Attribute display pattern are the showcase of the
// catalog. A story may not import the JSON (it shows only public API), so this holds them together.
describe('attributes outside a table', () => {
  const catalog = attributeCatalogSchema.parse(JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf-8')));
  const byId = (id: string) => catalog.attributes.find(a => a.id === id);

  it('never edits in place what the system sets', () => {
    for (const id of ['id', 'ip', 'recency', 'cve', 'response-code', 'trend']) {
      expect(byId(id)?.edit, id).toBeUndefined();
    }
  });

  it('gives a person-set value its editor', () => {
    expect(byId('name')?.edit).toBe('InlineEditInput');
    expect(byId('description')?.edit).toBe('InlineEditTextarea');
    expect(byId('tags')?.edit).toBe('InlineEditSelect multiple');
    expect(byId('setting')?.edit).toBe('Switch');
  });

  it('shows the exact form where there is room', () => {
    expect(byId('recency')?.detail).toContain("format='datetime'");
    expect(byId('count')?.detail).toContain("notation='standard'");
    expect(byId('id')?.detail).toContain("size='md'");
  });
});

describe('attribute-display stories follow the catalog', () => {
  const catalog = attributeCatalogSchema.parse(JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf-8')));
  const stories = fs.readFileSync(
    path.resolve(__dirname, '../../../src/guidelines/patterns/attribute-display.stories.tsx'),
    'utf-8',
  );

  it('has a column for every attribute, in catalog order, with the same widths and growth', () => {
    const columns = [
      ...stories.matchAll(
        /\n {4}id: '([a-z0-9-]+)',\n {4}name: '([^']+)',\n {4}component: [^\n]+\n {4}width: \[(\d+), (\d+), (\d+)\],\n {4}growth: '(\w+)',(?:\n {4}align: '(\w+)',)?/g,
      ),
    ].map(([, id, name, min, size, max, grow, align]) => ({
      id,
      name,
      width: { min: Number(min), size: Number(size), max: Number(max) },
      grow,
      align,
    }));

    expect(columns).toEqual(
      catalog.attributes.map(({ id, name, width, grow, align }) => ({
        id,
        name,
        width,
        grow,
        align,
      })),
    );
  });

  it('lists every status word with its color and mark', () => {
    const words = [
      ...stories.matchAll(
        /\n {4}label: '([^']+)',\n {4}color: '([\w-]+)',(\n {4}icon: true,)?\n {4}meaning:\s+(['"])(.+?)\4,\n/g,
      ),
    ].map(([, label, color, icon, , meaning]) => ({
      label,
      color,
      mark: icon ? 'icon' : 'dot',
      meaning,
    }));

    expect(words).toEqual(
      catalog.statuses.map(({ label, color, mark, meaning }) => ({ label, color, mark, meaning })),
    );
  });
});
