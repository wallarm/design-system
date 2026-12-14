import { describe, expect, it } from '@rstest/core';
import type { Attribute, GuidelinesMetadata } from '@wallarm-org/mcp-core';
import { findAttributes, formatAttribute, getAttributeDisplayText } from '../tools/attributes';

const attribute = (overrides: Partial<Attribute>): Attribute => ({
  id: 'status',
  group: 'Classification',
  name: 'Status',
  aliases: ['state', 'health'],
  cell: "<Badge variant='dotted' type='secondary' color={color}>{label}</Badge>",
  width: { min: 140, size: 140, max: 140 },
  grow: 'fixed',
  ...overrides,
});

const ATTRIBUTES: Attribute[] = [
  attribute({}),
  attribute({
    id: 'recency',
    group: 'Time',
    name: 'Recency',
    aliases: ['last seen', 'last active', 'updated'],
    cell: '<FormatDateTime value={date} />',
    width: { min: 110, size: 140, max: 180 },
    grow: 'content',
  }),
  attribute({
    id: 'roles',
    group: 'People',
    name: 'Roles',
    aliases: ['role'],
    cell: '<OverflowList items={roles} itemRenderer={renderRole} />',
    width: { min: 200, size: 256, max: 340 },
    grow: 'content',
    many: 'OverflowList: what fits, then "+N".',
  }),
];

const guidelines: GuidelinesMetadata = {
  version: '1.0.0',
  rules: '',
  guidelines: [],
  attributes: ATTRIBUTES,
  statuses: [
    {
      label: 'Active',
      color: 'green',
      mark: 'dot',
      meaning: 'An object works.',
      replaces: ['Connected'],
    },
  ],
};

describe('findAttributes', () => {
  it('finds an attribute by an alias, whatever the case', () => {
    expect(findAttributes(ATTRIBUTES, 'Last Seen').map(a => a.id)).toEqual(['recency']);
  });

  it('finds an attribute by a column name that contains an alias', () => {
    expect(findAttributes(ATTRIBUTES, 'User roles')[0]?.id).toBe('roles');
  });

  it('ranks an exact name above a shared word', () => {
    expect(findAttributes(ATTRIBUTES, 'status')[0]?.id).toBe('status');
  });

  it('matches whole words only and prefers the more specific key', () => {
    const list = [
      ...ATTRIBUTES,
      attribute({ id: 'ip', name: 'IP address', aliases: ['ip', 'ips'] }),
      attribute({ id: 'count', name: 'Count', aliases: ['unique', 'requests'] }),
    ];
    expect(findAttributes(list, 'Unique IPs')[0]?.id).toBe('count');
    expect(findAttributes(list, 'Description').map(a => a.id)).toEqual([]);
  });

  it('returns nothing for an unknown attribute', () => {
    expect(findAttributes(ATTRIBUTES, 'weather')).toEqual([]);
  });
});

describe('formatAttribute', () => {
  it('prints the cell, the column widths and how the column grows', () => {
    const text = formatAttribute(ATTRIBUTES[1] as Attribute);
    expect(text).toContain('<FormatDateTime value={date} />');
    expect(text).toContain('`size: 140, minSize: 110, maxSize: 180`');
    expect(text).toContain('never grows on its own');
  });

  it('adds the status vocabulary to the status attribute only', () => {
    expect(formatAttribute(ATTRIBUTES[0] as Attribute, guidelines.statuses)).toContain(
      '**Active** (green): An object works. Not: Connected.',
    );
    expect(formatAttribute(ATTRIBUTES[2] as Attribute, guidelines.statuses)).not.toContain(
      'Status vocabulary',
    );
  });
});

describe('getAttributeDisplayText', () => {
  it('lists the catalog by group when no attribute is passed', () => {
    const text = getAttributeDisplayText(guidelines);
    expect(text).toContain('**Time**: Recency (`recency`)');
    expect(text).toContain("get_guideline({ slug: 'patterns/attribute-display' })");
  });

  it('returns the best match and names the other close ones', () => {
    const text = getAttributeDisplayText(guidelines, 'role');
    expect(text).toContain('## Roles (`roles`)');
    expect(text).toContain('Several values: OverflowList');
  });

  it('points to the steps for a new cell when nothing matches', () => {
    const text = getAttributeDisplayText(guidelines, 'weather');
    expect(text).toContain('No attribute matches "weather"');
    expect(text).toContain('Not in the catalog');
  });

  it('says so when the design system ships no catalog', () => {
    expect(getAttributeDisplayText({ version: '1.0.0', rules: '', guidelines: [] })).toContain(
      'not available',
    );
  });
});
