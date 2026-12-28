// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The `data menu renderers` cases are UI SDK's (packages/core/test/menu-data.test.ts): the fields
// come from MENU_DATA_SCHEMA instead of the TS checker (TypeScript 7 has no JS API), and only the
// React renderer exists. The rest are ours.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from '@rstest/core';

import { isRecord, prop } from '../kernel/narrow';
import {
  LIST_DATA_SCHEMA,
  type ListData,
  listDataProblems,
  MENU_DATA_SCHEMA,
  type MenuData,
  menuDataProblems,
} from './listData';

const LIST: ListData = [
  'plain',
  { value: 'apple', label: 'Apple', disabled: true, keywords: ['fruit'] },
  { type: 'separator' },
  {
    type: 'group',
    label: 'More',
    items: ['pear', { type: 'group', items: [{ value: 'fig', label: 'Fig' }] }],
  },
  { type: 'group', items: [] },
];

const MENU: MenuData = [
  'open',
  {
    type: 'item',
    value: 'delete',
    label: 'Delete',
    disabled: false,
    closeOnSelect: false,
    shortcut: 'Mod+D',
    destructive: true,
    keywords: ['remove'],
  },
  { type: 'separator' },
  { type: 'group', label: 'View', items: [{ value: 'zoom', label: 'Zoom' }] },
  {
    type: 'checkbox',
    value: 'wrap',
    label: 'Wrap',
    checked: true,
    defaultChecked: false,
    disabled: false,
    closeOnSelect: true,
  },
  {
    type: 'radio-group',
    name: 'sort',
    label: 'Sort',
    value: null,
    defaultValue: 'name',
    items: [
      { value: 'name', label: 'Name' },
      { value: 'date', label: 'Date', disabled: true },
    ],
  },
  // A submenu starts its own values: `open` again is fine.
  { type: 'submenu', label: 'Share', disabled: false, items: ['open', 'email'] },
];

const BAD: [unknown, string][] = [
  [['a', 'b', { value: 'a', label: 'A' }], 'items[2].value duplicates items[0]'],
  [
    [{ value: 'x', label: 'X' }, 'y', { type: 'group', items: [{ value: 'x', label: 'X2' }] }],
    'items[2].items[0].value duplicates items[0].value',
  ],
  [[{ type: 'group' }], 'items[0].items is missing'],
  [[{ type: 'group', items: 'nope' }], 'items[0].items must be an array'],
  [[{ value: 2, label: 'Two' }], 'items[0].value must be a string'],
  [[{ label: 'No value' }], 'items[0].value is missing'],
  [[{ value: 'v', label: 'V', disabled: 'yes' }], 'items[0].disabled must be a boolean'],
  [[{ value: 'v', label: 'V', keywords: [1] }], 'items[0].keywords must be an array of strings'],
  [[42], 'items[0] must be a string or an object'],
  [
    [{ type: 'seperator' }],
    'items[0].type "seperator" is not separator, group; did you mean "separator"?',
  ],
  [{ items: [] }, 'items must be an array'],
];

describe('listDataProblems', () => {
  it('gives nothing for a valid nested list', () => {
    expect(listDataProblems(LIST)).toEqual([]);
  });

  for (const [data, problem] of BAD) {
    it(`names ${problem}`, () => {
      expect(listDataProblems(data)).toEqual([problem]);
    });
  }

  it('names every problem at once, in order', () => {
    expect(
      listDataProblems([
        'a',
        { value: 'a', label: 'A2' },
        { type: 'group' },
        { value: 2, label: 'Two' },
        { type: 'seperator' },
      ]),
    ).toEqual([
      'items[1].value duplicates items[0]',
      'items[2].items is missing',
      'items[3].value must be a string',
      'items[4].type "seperator" is not separator, group; did you mean "separator"?',
    ]);
  });

  it("doesn't take menu kinds", () => {
    expect(listDataProblems([{ type: 'checkbox', value: 'c', label: 'C' }])).toEqual([
      'items[0].type "checkbox" is not separator, group',
    ]);
  });
});

describe('menuDataProblems', () => {
  it('gives nothing for every kind', () => {
    expect(menuDataProblems(MENU)).toEqual([]);
  });

  it('names a mistyped kind with a hint, and each bad field of the menu kinds', () => {
    expect(
      menuDataProblems([
        { type: 'submenu', items: [] },
        { type: 'chekbox', value: 'c', label: 'C' },
        { type: 'checkbox', value: 'c', label: 'C', checked: 'yes' },
        { type: 'radio-group', name: 'r', items: [{ value: 'open', label: 'Open' }] },
        { type: 'radio-group', name: 's', value: 3, items: [] },
        'open',
        { type: 'item', value: 'x', label: 'X', shortcut: 1 },
      ]),
    ).toEqual([
      'items[0].label is missing',
      'items[1].type "chekbox" is not separator, group, item, checkbox, radio-group, submenu; did you mean "checkbox"?',
      'items[2].checked must be a boolean',
      'items[4].value must be a string or null',
      'items[5] duplicates items[3].items[0].value',
      'items[6].shortcut must be a string',
    ]);
    expect(
      menuDataProblems([
        { type: 'radio-group', name: 'r', items: [{ value: 'a', label: 'A' }, { label: 'L' }, 7] },
      ]),
    ).toEqual(['items[0].items[1].value is missing', 'items[0].items[2] must be an object']);
  });
});

// A structural JSON Schema check for these two schemas: `type`, `required`, `enum`, `properties`,
// `items`, `oneOf`, local `$ref` and the `false` schema only.
function valid(value: unknown, schema: unknown, root: unknown): boolean {
  if (typeof schema === 'boolean') return schema;
  if (!isRecord(schema)) throw new Error('Not a schema (a bad $ref?)');
  const { $ref, oneOf, type, items, required, properties } = schema;
  const allowed: unknown = schema.enum;
  if (typeof $ref === 'string') {
    return valid(value, prop(prop(root, '$defs'), $ref.replace('#/$defs/', '')), root);
  }
  const options: unknown = oneOf;
  if (Array.isArray(options)) {
    const list: unknown[] = options;
    return list.filter(option => valid(value, option, root)).length === 1;
  }
  const kindOf = (v: unknown) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
  if (type && ![type].flat().includes(kindOf(value))) return false;
  if (Array.isArray(allowed)) {
    const list: unknown[] = allowed;
    if (!list.includes(value)) return false;
  }
  if (Array.isArray(value) && items) {
    const list: unknown[] = value;
    return list.every(entry => valid(entry, items, root));
  }
  if (kindOf(value) !== 'object' || !isRecord(value)) return true;
  const keys: unknown = required;
  const requiredKeys: unknown[] = Array.isArray(keys) ? keys : [];
  if (requiredKeys.some(key => typeof key === 'string' && value[key] === undefined)) return false;
  return Object.entries(isRecord(properties) ? properties : {}).every(
    ([key, property]) => value[key] === undefined || valid(value[key], property, root),
  );
}

describe('LIST_DATA_SCHEMA and MENU_DATA_SCHEMA', () => {
  const list = LIST_DATA_SCHEMA;
  const menu = MENU_DATA_SCHEMA;

  it('are draft 2020-12 schemas with our ids', () => {
    expect(list.$schema).toBe('https://json-schema.org/draft/2020-12/schema');
    expect(list.$id).toBe('https://wallarm.github.io/design-system/schemas/list-data.json');
    expect(menu.$id).toBe('https://wallarm.github.io/design-system/schemas/menu-data.json');
  });

  it('take the valid fixtures', () => {
    expect(valid(LIST, list, list)).toBe(true);
    expect(valid(MENU, menu, menu)).toBe(true);
    expect(valid(LIST, menu, menu)).toBe(true);
  });

  it('refuse the malformed ones, except duplicates (only the check sees those)', () => {
    for (const [data, problem] of BAD) {
      expect(valid(data, list, list), problem).toBe(problem.includes('duplicates'));
    }
    expect(valid([{ type: 'checkbox', value: 'c', label: 'C' }], list, list)).toBe(false);
    expect(valid([{ type: 'submenu', items: [] }], menu, menu)).toBe(false);
    expect(valid([{ type: 'radio-group', name: 'r', value: 3, items: [] }], menu, menu)).toBe(
      false,
    );
  });
});

// Every field of every menu item kind reaches its part, so a field added to `MenuData` fails here
// until `MenuItems` uses it.
describe('data menu renderers', () => {
  const defs: Record<string, unknown> = MENU_DATA_SCHEMA.$defs;
  const kinds = Object.keys(defs).filter(name => name !== 'entry');
  // Fields `MenuItems` has no use for, with the reason.
  const unused: Record<string, string> = {
    'item.keywords': "Menus don't filter. Keywords come with data shared with Command.",
    'item.shortcut': 'The menu item slot takes `shortcut` from Task 3 (R304).',
    'item.destructive': 'Visual: it reaches the part through `itemProps` (R329).',
  };

  // The code that renders one item kind: from its case label to the next one.
  function caseBlocks(code: string, types: string[]) {
    const starts = types
      .map(type => ({ type, index: code.indexOf(`case '${type}':`) }))
      .sort((a, b) => a.index - b.index);
    return Object.fromEntries(
      starts.map(({ type, index }, i) => [
        type,
        code.slice(index, starts[i + 1]?.index ?? code.length),
      ]),
    );
  }

  it("the core's item types are all known", () => {
    expect(kinds.sort()).toEqual([
      'checkbox',
      'group',
      'item',
      'radio-group',
      'separator',
      'submenu',
    ]);
  });

  it('react passes every field of every item type', () => {
    const source = readFileSync(join(__dirname, '../react/ListItems.tsx'), 'utf8');
    const code = source.slice(source.indexOf('function renderMenu'));
    const blocks = caseBlocks(code, kinds);
    const missing: string[] = [];
    for (const kind of kinds) {
      const block = blocks[kind];
      expect(block, `react renders ${kind}`).toBeDefined();
      const properties = prop(defs[kind], 'properties');
      for (const field of Object.keys(isRecord(properties) ? properties : {})) {
        if (field !== 'type' && !block?.includes(`item.${field}`)) missing.push(`${kind}.${field}`);
      }
      const radio = prop(prop(prop(properties, 'items'), 'items'), 'properties');
      for (const field of Object.keys(isRecord(radio) ? radio : {})) {
        if (!block?.includes(`radio.${field}`)) missing.push(`${kind}.items[].${field}`);
      }
    }
    expect(missing.filter(field => !unused[field])).toEqual([]);
  });
});
