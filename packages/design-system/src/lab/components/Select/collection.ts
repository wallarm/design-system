// An Ark-free stand-in for Ark's `createListCollection`, with the semantics the DS Select
// stories use: `items`, `size`, `firstValue`, first-seen `group()`, `filter()` that keeps
// the options, `find`, `stringify` and `isItemDisabled`. Plus `tree`, the items as
// `PathNode`s for nested levels and `pathSearch`.
import type { PathNode } from '@wallarm-org/behaviors';

import type { SelectDataItem as DsSelectDataItem } from '../../../components/Select/types';

/** The DS `SelectDataItem`, plus `children` for nested levels. */
export interface SelectDataItem extends DsSelectDataItem {
  children?: SelectDataItem[];
}

export interface ListCollection<T extends SelectDataItem> {
  items: T[];
  size: number;
  /** The first enabled value in group order, or null. */
  firstValue: string | null;
  /** `[groupKey, items]` in first-seen order; one `''` group without `groupBy`. */
  group(): [string, T[]][];
  filter(fn: (itemString: string, index: number, item: T) => boolean): ListCollection<T>;
  /** The item at any depth. */
  find(value: string): T | undefined;
  /** The item's string, or `''` for a value the collection lacks. */
  stringify(value: string): string;
  isItemDisabled(item: T): boolean;
  /** The tree, for nested levels and pathSearch. */
  tree: PathNode[];
  /** @internal A `useSelectSearch` result's search, which the lab parts read. */
  search?: SelectSearch<T>;
  /** Loaded items as `PathNode`s, with the same accessors (a `loadChildren` result). */
  toNodes(items: T[]): PathNode[];
}

/** @internal What `useSelectSearch` hands the lab parts through the collection. */
export interface SelectSearch<T extends SelectDataItem> {
  query: string;
  /** `'all'`: `SelectLevels` lists the matches at every loaded depth; `'top'`: `items` is filtered. */
  in: 'all' | 'top';
  /** Whether `SelectSearchInput` renders: the top level reached `searchThreshold`. */
  searchable: boolean;
  // A method, so a `SelectSearch<T>` is a `SelectSearch<SelectDataItem>` (the context's).
  filterFn?(itemString: string, item: T, query: string): boolean;
}

interface ListCollectionOptions<T extends SelectDataItem> {
  items: T[];
  itemToString?: (item: T) => string;
  groupBy?: (item: T) => string;
  isItemDisabled?: (item: T) => boolean;
  /** An item without `children` that opens a level `loadChildren` loads (FilterCascade's). */
  hasChildren?: (item: T) => boolean;
  /** An item without children that opens a content level (`SelectLevels` `renderContent`, R76). */
  isContent?: (item: T) => boolean;
}

/** `T`'s children are `T` too: the accessors and `find` take items of any depth. */
export function createListCollection<T extends SelectDataItem & { children?: T[] }>(
  opts: ListCollectionOptions<T>,
): ListCollection<T> {
  const { groupBy } = opts;
  const items = [...opts.items];
  const stringifyItem = (item: T) => opts.itemToString?.(item) ?? item.label;
  const isItemDisabled = (item: T) => opts.isItemDisabled?.(item) ?? Boolean(item.disabled);

  const group = (): [string, T[]][] => {
    if (!groupBy) return [['', [...items]]];
    const groups = new Map<string, T[]>();
    for (const item of items) {
      const key = groupBy(item);
      const list = groups.get(key);
      if (list) list.push(item);
      else groups.set(key, [item]);
    }
    return [...groups];
  };

  // An item's children are items of the same type, so the options apply to them too.
  const find = (value: string, list = items): T | undefined => {
    for (const item of list) {
      if (item.value === value) return item;
      const inner = item.children && find(value, item.children);
      if (inner) return inner;
    }
    return undefined;
  };

  const toNode = (item: T): PathNode => {
    const node: PathNode = { value: item.value, label: stringifyItem(item) };
    if (isItemDisabled(item)) node.disabled = true;
    if (item.children) node.children = item.children.map(toNode);
    else if (opts.hasChildren?.(item)) node.lazy = true;
    else if (opts.isContent?.(item)) node.content = true;
    return node;
  };

  return {
    items,
    size: items.length,
    firstValue:
      group()
        .flatMap(([, list]) => list)
        .find(item => !isItemDisabled(item))?.value ?? null,
    group,
    filter: fn =>
      createListCollection({
        ...opts,
        items: items.filter((item, index) => fn(stringifyItem(item), index, item)),
      }),
    find: value => find(value),
    stringify: value => {
      const item = find(value);
      return item ? stringifyItem(item) : '';
    },
    isItemDisabled,
    tree: items.map(toNode),
    toNodes: list => list.map(toNode),
  };
}
