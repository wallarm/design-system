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
type Fields = Readonly<Record<string, readonly [Kind, 'required'?]>>;
interface KindType {
  string: string;
  boolean: boolean;
  strings: string[];
  nullable: string | null;
}
type RequiredKeys<F extends Fields> = {
  [K in keyof F]: F[K] extends readonly [Kind, 'required'] ? K : never;
}[keyof F];
/** What an entry whose fields fit `F` has: each required field, and each optional one maybe. */
type Shape<F extends Fields> = { -readonly [K in RequiredKeys<F>]: KindType[F[K][0]] } & {
  -readonly [K in Exclude<keyof F, RequiredKeys<F>>]?: KindType[F[K][0]];
};

const ITEM = {
  value: ['string', 'required'],
  label: ['string', 'required'],
  disabled: ['boolean'],
  keywords: ['strings'],
} as const satisfies Fields;
const MENU_ITEM = {
  ...ITEM,
  closeOnSelect: ['boolean'],
  shortcut: ['string'],
  destructive: ['boolean'],
} as const satisfies Fields;
const CHECKBOX = {
  value: ['string', 'required'],
  label: ['string', 'required'],
  checked: ['boolean'],
  defaultChecked: ['boolean'],
  disabled: ['boolean'],
  closeOnSelect: ['boolean'],
} as const satisfies Fields;
const RADIO_GROUP = {
  name: ['string', 'required'],
  label: ['string'],
  value: ['nullable'],
  defaultValue: ['nullable'],
} as const satisfies Fields;
const GROUP = { label: ['string'] } as const satisfies Fields;
const SUBMENU = { label: ['string', 'required'], disabled: ['boolean'] } as const satisfies Fields;
const RADIO = {
  value: ['string', 'required'],
  label: ['string', 'required'],
  disabled: ['boolean'],
} as const satisfies Fields;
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
  problems: string[];
}
type Seen = Map<string, string>;
type Keep<E> = (entry: unknown, at: string, seen: Seen, walk: Walk) => E[];
type Entry = Record<string, unknown>;

/** Whether `entry`'s fields fit `fields`; names each one that doesn't. */
function fieldsFit<F extends Fields>(
  entry: Entry,
  fields: F,
  at: string,
  walk: Walk,
): entry is Entry & Shape<F> {
  let ok = true;
  const table: Fields = fields;
  for (const [key, [kind, required]] of Object.entries(table)) {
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

/** Whether `entry` is of `type`. */
const isType = <T extends string>(entry: Entry, type: T): entry is Entry & { type: T } =>
  entry.type === type;

/** Whether `value` is new in this menu or list; names the entry it duplicates if not. */
function unique(value: string, at: string, seen: Seen, walk: Walk) {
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

function entries<E>(data: unknown[], at: string, seen: Seen, walk: Walk, keep: Keep<E>): E[] {
  return data.flatMap((entry, index) => keep(entry, `${at}[${index}]`, seen, walk));
}

// An object entry of a known type, or `undefined` once its problem is named.
function known(entry: unknown, at: string, types: string[], walk: Walk): Entry | undefined {
  if (!isRecord(entry)) {
    walk.problems.push(`${at} must be a string or an object`);
    return undefined;
  }
  const { type } = entry;
  if (type !== undefined && !(typeof type === 'string' && types.includes(type))) {
    const hint = typeof type === 'string' ? closest(type, types) : undefined;
    const mean = hint ? `; did you mean "${hint}"?` : '';
    walk.problems.push(`${at}.type ${JSON.stringify(type)} is not ${types.join(', ')}${mean}`);
    return undefined;
  }
  return entry;
}

// The nested entries of a group, submenu or radio group whose fields fit, else `undefined`.
function nested(entry: Entry, fit: boolean, at: string, walk: Walk): unknown[] | undefined {
  const { items } = entry;
  return isList(items, `${at}.items`, walk) && fit ? items : undefined;
}

// One list entry, as a one-element array to keep, or an empty one to leave out.
function keepList(value: unknown, at: string, seen: Seen, walk: Walk): ListData {
  if (typeof value === 'string') return unique(value, at, seen, walk) ? [value] : [];
  const entry = known(value, at, LIST_TYPES, walk);
  if (!entry) return [];
  if (isType(entry, 'separator')) return [entry];
  if (isType(entry, 'group')) {
    const items = nested(entry, fieldsFit(entry, GROUP, at, walk), at, walk);
    return items ? [{ ...entry, items: entries(items, `${at}.items`, seen, walk, keepList) }] : [];
  }
  return fieldsFit(entry, ITEM, at, walk) && unique(entry.value, `${at}.value`, seen, walk)
    ? [entry]
    : [];
}

// One menu entry, as a one-element array to keep, or an empty one to leave out.
function keepMenu(value: unknown, at: string, seen: Seen, walk: Walk): MenuData {
  if (typeof value === 'string') return unique(value, at, seen, walk) ? [value] : [];
  const entry = known(value, at, MENU_TYPES, walk);
  if (!entry) return [];
  if (isType(entry, 'separator')) return [entry];
  if (isType(entry, 'group')) {
    const items = nested(entry, fieldsFit(entry, GROUP, at, walk), at, walk);
    return items ? [{ ...entry, items: entries(items, `${at}.items`, seen, walk, keepMenu) }] : [];
  }
  if (isType(entry, 'submenu')) {
    const fit = fieldsFit(entry, SUBMENU, at, walk);
    const items = nested(entry, fit, at, walk);
    return fit && items
      ? [{ ...entry, items: entries(items, `${at}.items`, new Map(), walk, keepMenu) }]
      : [];
  }
  if (isType(entry, 'radio-group')) {
    const fit = fieldsFit(entry, RADIO_GROUP, at, walk);
    const items = nested(entry, fit, at, walk);
    if (!fit || !items) return [];
    const radios = items.flatMap((radio, index) => {
      const where = `${at}.items[${index}]`;
      if (!isRecord(radio)) {
        walk.problems.push(`${where} must be an object`);
        return [];
      }
      return fieldsFit(radio, RADIO, where, walk) &&
        unique(radio.value, `${where}.value`, seen, walk)
        ? [radio]
        : [];
    });
    return [{ ...entry, items: radios }];
  }
  if (isType(entry, 'checkbox')) {
    return fieldsFit(entry, CHECKBOX, at, walk) && unique(entry.value, `${at}.value`, seen, walk)
      ? [entry]
      : [];
  }
  return fieldsFit(entry, MENU_ITEM, at, walk) && unique(entry.value, `${at}.value`, seen, walk)
    ? [entry]
    : [];
}

function clean<E>(data: unknown, keep: Keep<E>): { items: E[]; problems: string[] } {
  const walk: Walk = { problems: [] };
  const items = isList(data, 'items', walk) ? entries(data, 'items', new Map(), walk, keep) : [];
  return { items, problems: walk.problems };
}

/** `data`'s renderable entries (bad ones left out, nested lists cleaned) and every problem. */
export const cleanListData = (data: unknown): { items: ListData; problems: string[] } =>
  clean(data, keepList);

/** `data`'s renderable entries (bad ones left out, nested menus cleaned) and every problem. */
export const cleanMenuData = (data: unknown): { items: MenuData; problems: string[] } =>
  clean(data, keepMenu);

/**
 * Every problem in list data a model wrote, as `items[<i>]…: <what>`: `items[3].value duplicates
 * items[1].value`, `items[2].items is missing`, `items[0].value must be a string`, a mistyped
 * `type` with a "did you mean". Empty when the data is valid.
 * @experimental
 */
export const listDataProblems = (data: unknown): string[] => clean(data, keepList).problems;

/**
 * Every problem in menu data a model wrote, like `listDataProblems`. Values are unique within
 * one menu, radio items included; a submenu starts its own.
 * @experimental
 */
export const menuDataProblems = (data: unknown): string[] => clean(data, keepMenu).problems;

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
