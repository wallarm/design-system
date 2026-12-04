// List and menu data (L2-02): the shapes `ListItems` and `MenuItems` render, a check that names every
// entry a model got wrong, and JSON Schemas of both. Ours; the types are UI SDK's `ListData` and
// `MenuData` with string values only.
import { closest } from '../kernel/closest';

/** One option of a data list. `keywords` is for filtering and never reaches the DOM. @experimental */
export type ListItemData = {
  value: string;
  label: string;
  disabled?: boolean;
  keywords?: string[];
};

/**
 * A list as data: a string is an option whose value is its label. Values are unique across the
 * whole list, groups included.
 * @experimental
 */
export type ListData = (
  | string
  | ListItemData
  | { type: 'separator' }
  | { type: 'group'; label?: string; items: ListData }
)[];

/**
 * A menu as data. Values are unique within one menu (radio items included); a submenu starts
 * its own. A radio group's `name` keys it and is the first argument of `onValueChange`.
 * @experimental
 */
export type MenuData = (
  | string
  | (ListItemData & {
      type?: 'item';
      closeOnSelect?: boolean;
      shortcut?: string;
      destructive?: boolean;
    })
  | { type: 'separator' }
  | { type: 'group'; label?: string; items: MenuData }
  | {
      type: 'checkbox';
      value: string;
      label: string;
      checked?: boolean;
      defaultChecked?: boolean;
      disabled?: boolean;
      closeOnSelect?: boolean;
    }
  | {
      type: 'radio-group';
      name: string;
      label?: string;
      value?: string | null;
      defaultValue?: string | null;
      items: { value: string; label: string; disabled?: boolean }[];
    }
  | { type: 'submenu'; label: string; items: MenuData; disabled?: boolean }
)[];

type Kind = 'string' | 'boolean' | 'strings' | 'nullable';
type Fields = Record<string, [Kind, 'required'?]>;

const ITEM: Fields = {
  value: ['string', 'required'],
  label: ['string', 'required'],
  disabled: ['boolean'],
  keywords: ['strings'],
};
const MENU_FIELDS: Record<string, Fields> = {
  item: { ...ITEM, closeOnSelect: ['boolean'], shortcut: ['string'], destructive: ['boolean'] },
  checkbox: {
    value: ['string', 'required'],
    label: ['string', 'required'],
    checked: ['boolean'],
    defaultChecked: ['boolean'],
    disabled: ['boolean'],
    closeOnSelect: ['boolean'],
  },
  'radio-group': {
    name: ['string', 'required'],
    label: ['string'],
    value: ['nullable'],
    defaultValue: ['nullable'],
  },
  group: { label: ['string'] },
  submenu: { label: ['string', 'required'], disabled: ['boolean'] },
  separator: {},
};
const RADIO: Fields = {
  value: ['string', 'required'],
  label: ['string', 'required'],
  disabled: ['boolean'],
};
const LIST_FIELDS: Record<string, Fields> = {
  item: ITEM,
  group: { label: ['string'] },
  separator: {},
};
const LIST_TYPES = ['separator', 'group'];
const MENU_TYPES = ['separator', 'group', 'item', 'checkbox', 'radio-group', 'submenu'];

const MUST: Record<Kind, string> = {
  string: 'a string',
  boolean: 'a boolean',
  strings: 'an array of strings',
  nullable: 'a string or null',
};
const fits: Record<Kind, (v: unknown) => boolean> = {
  string: v => typeof v === 'string',
  boolean: v => typeof v === 'boolean',
  strings: v => Array.isArray(v) && v.every(s => typeof s === 'string'),
  nullable: v => v === null || typeof v === 'string',
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

interface Walk {
  menu: boolean;
  problems: string[];
}

/** Whether `entry`'s fields fit `fields`; names each one that doesn't. */
function fieldsFit(entry: Record<string, unknown>, fields: Fields, at: string, walk: Walk) {
  let ok = true;
  for (const [key, [kind, required]] of Object.entries(fields)) {
    const value = entry[key];
    if (value === undefined) {
      if (required) walk.problems.push(`${at}.${key} is missing`);
      ok &&= !required;
    } else if (!fits[kind](value)) {
      walk.problems.push(`${at}.${key} must be ${MUST[kind]}`);
      ok = false;
    }
  }
  return ok;
}

/** Whether `value` is new in this menu or list; names the entry it duplicates if not. */
function unique(value: string, at: string, seen: Map<string, string>, walk: Walk) {
  const first = seen.get(value);
  if (first !== undefined) walk.problems.push(`${at} duplicates ${first}`);
  else seen.set(value, at);
  return first === undefined;
}

/** Whether `data` is an array; names it if not. */
function isList(data: unknown, at: string, walk: Walk): data is unknown[] {
  if (data === undefined) walk.problems.push(`${at} is missing`);
  else if (!Array.isArray(data)) walk.problems.push(`${at} must be an array`);
  return Array.isArray(data);
}

function entries(data: unknown[], at: string, seen: Map<string, string>, walk: Walk): unknown[] {
  return data.flatMap((entry, index) => keep(entry, `${at}[${index}]`, seen, walk));
}

// One entry, as a one-element array to keep, or an empty one to leave out.
function keep(entry: unknown, at: string, seen: Map<string, string>, walk: Walk): unknown[] {
  if (typeof entry === 'string') return unique(entry, at, seen, walk) ? [entry] : [];
  if (!isRecord(entry)) {
    walk.problems.push(`${at} must be a string or an object`);
    return [];
  }
  const types = walk.menu ? MENU_TYPES : LIST_TYPES;
  const type = entry.type ?? 'item';
  if (entry.type !== undefined && !types.includes(type as string)) {
    const hint = typeof type === 'string' ? closest(type, types) : undefined;
    const mean = hint ? `; did you mean "${hint}"?` : '';
    walk.problems.push(`${at}.type ${JSON.stringify(type)} is not ${types.join(', ')}${mean}`);
    return [];
  }
  const fields = (walk.menu ? MENU_FIELDS : LIST_FIELDS)[type as string] ?? {};
  const fit = fieldsFit(entry, fields, at, walk);
  const nested = type === 'group' || type === 'submenu' || type === 'radio-group';
  const list = nested && isList(entry.items, `${at}.items`, walk);
  if (!fit || (nested && !list)) return [];
  const items = entry.items as unknown[];
  switch (type) {
    case 'separator':
      return [entry];
    case 'group':
      return [{ ...entry, items: entries(items, `${at}.items`, seen, walk) }];
    case 'submenu':
      return [{ ...entry, items: entries(items, `${at}.items`, new Map(), walk) }];
    case 'radio-group': {
      const radios = items.flatMap((radio, index) => {
        const where = `${at}.items[${index}]`;
        if (!isRecord(radio)) {
          walk.problems.push(`${where} must be an object`);
          return [];
        }
        const ok = fieldsFit(radio, RADIO, where, walk);
        return ok && unique(radio.value as string, `${where}.value`, seen, walk) ? [radio] : [];
      });
      return [{ ...entry, items: radios }];
    }
    default:
      return unique(entry.value as string, `${at}.value`, seen, walk) ? [entry] : [];
  }
}

function clean(data: unknown, menu: boolean) {
  const walk: Walk = { menu, problems: [] };
  const items = isList(data, 'items', walk) ? entries(data, 'items', new Map(), walk) : [];
  return { items, problems: walk.problems };
}

/** `data`'s renderable entries (bad ones left out, nested lists cleaned) and every problem. */
export const cleanListData = (data: unknown) =>
  clean(data, false) as { items: ListData; problems: string[] };

/** `data`'s renderable entries (bad ones left out, nested menus cleaned) and every problem. */
export const cleanMenuData = (data: unknown) =>
  clean(data, true) as { items: MenuData; problems: string[] };

/**
 * Every problem in list data a model wrote, as `items[<i>]…: <what>`: `items[3].value duplicates
 * items[1].value`, `items[2].items is missing`, `items[0].value must be a string`, a mistyped
 * `type` with a "did you mean". Empty when the data is valid.
 * @experimental
 */
export const listDataProblems = (data: unknown): string[] => clean(data, false).problems;

/**
 * Every problem in menu data a model wrote, like `listDataProblems`. Values are unique within
 * one menu, radio items included; a submenu starts its own.
 * @experimental
 */
export const menuDataProblems = (data: unknown): string[] => clean(data, true).problems;

const SCHEMA = 'https://json-schema.org/draft/2020-12/schema';
const str = { type: 'string' } as const;
const bool = { type: 'boolean' } as const;
const tag = (type: string) => ({ enum: [type] });
const listOf = (ref: string) => ({ type: 'array', items: { $ref: ref } });
const item = {
  type: 'object',
  required: ['value', 'label'],
  // `type: false`: a list option has no `type` (a menu item's may be `item`).
  properties: {
    type: false,
    value: str,
    label: str,
    disabled: bool,
    keywords: { type: 'array', items: str },
  },
};
const separator = { type: 'object', required: ['type'], properties: { type: tag('separator') } };

/**
 * JSON Schema (draft 2020-12) of `ListData`. Unique values are checked by `listDataProblems`, not
 * the schema.
 * @experimental
 */
export const LIST_DATA_SCHEMA = {
  $schema: SCHEMA,
  $id: 'https://wallarm.github.io/design-system/schemas/list-data.json',
  title: 'ListData',
  description: 'A list as data. A string is an option whose value is its label.',
  ...listOf('#/$defs/entry'),
  $defs: {
    entry: {
      oneOf: [
        str,
        { $ref: '#/$defs/item' },
        { $ref: '#/$defs/separator' },
        { $ref: '#/$defs/group' },
      ],
    },
    item,
    separator,
    group: {
      type: 'object',
      required: ['type', 'items'],
      properties: { type: tag('group'), label: str, items: listOf('#/$defs/entry') },
    },
  },
} as const;

/**
 * JSON Schema (draft 2020-12) of `MenuData`. Unique values are checked by `menuDataProblems`, not
 * the schema.
 * @experimental
 */
export const MENU_DATA_SCHEMA = {
  $schema: SCHEMA,
  $id: 'https://wallarm.github.io/design-system/schemas/menu-data.json',
  title: 'MenuData',
  description: 'A menu as data. A string is an item whose value is its label.',
  ...listOf('#/$defs/entry'),
  $defs: {
    entry: {
      oneOf: [
        str,
        { $ref: '#/$defs/item' },
        { $ref: '#/$defs/separator' },
        { $ref: '#/$defs/group' },
        { $ref: '#/$defs/checkbox' },
        { $ref: '#/$defs/radio-group' },
        { $ref: '#/$defs/submenu' },
      ],
    },
    item: {
      ...item,
      properties: {
        ...item.properties,
        type: tag('item'),
        closeOnSelect: bool,
        shortcut: str,
        destructive: bool,
      },
    },
    separator,
    group: {
      type: 'object',
      required: ['type', 'items'],
      properties: { type: tag('group'), label: str, items: listOf('#/$defs/entry') },
    },
    checkbox: {
      type: 'object',
      required: ['type', 'value', 'label'],
      properties: {
        type: tag('checkbox'),
        value: str,
        label: str,
        checked: bool,
        defaultChecked: bool,
        disabled: bool,
        closeOnSelect: bool,
      },
    },
    'radio-group': {
      type: 'object',
      required: ['type', 'name', 'items'],
      properties: {
        type: tag('radio-group'),
        name: str,
        label: str,
        value: { type: ['string', 'null'] },
        defaultValue: { type: ['string', 'null'] },
        items: {
          type: 'array',
          items: {
            type: 'object',
            required: ['value', 'label'],
            properties: { value: str, label: str, disabled: bool },
          },
        },
      },
    },
    submenu: {
      type: 'object',
      required: ['type', 'label', 'items'],
      properties: {
        type: tag('submenu'),
        label: str,
        disabled: bool,
        items: listOf('#/$defs/entry'),
      },
    },
  },
} as const;
