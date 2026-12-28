import type { ReactNode } from 'react';

import { parentKey } from '@wallarm-org/behaviors';

import {
  createListCollection,
  type ListCollection,
  type SelectDataItem,
} from '../Select/collection';

/** How a `FilterCascade` reads the consumer's own objects (DS). */
export interface FilterCascadeAccessors<T> {
  /** Unique among its siblings; a picked path is these values, top level first. */
  getValue: (item: T) => string;
  /** What the option, typeahead, search and the trigger read. */
  getLabel: (item: T) => string;
  /** The next level, when it is already known. */
  getChildren?: (item: T) => T[] | undefined;
  /**
   * Whether the item opens a level whose items are not known yet — they come from the root's
   * `loadChildren` when the item is first highlighted.
   */
  hasChildren?: (item: T) => boolean;
  isDisabled?: (item: T) => boolean;
  /** Before the label in the option and in the trigger — a status dot, an icon. */
  getIcon?: (item: T) => ReactNode;
  /** The option's second line — a count, a hint. */
  getDescription?: (item: T) => ReactNode;
}

/** What a `FilterCascade` picks from: the top level and how to read it. */
export interface FilterCascadeCollection<T> {
  items: T[];
  accessors: FilterCascadeAccessors<T>;
}

/** An item read without accessors: `{ value, label, children?, disabled? }`. */
export interface DefaultItem {
  value: string;
  label: string;
  children?: DefaultItem[];
  disabled?: boolean;
}

const defaultAccessors: FilterCascadeAccessors<DefaultItem> = {
  getValue: item => item.value,
  getLabel: item => item.label,
  getChildren: item => item.children,
  isDisabled: item => Boolean(item.disabled),
};

/**
 * The collection a `FilterCascade` picks from. Items can be any objects — say how to read them;
 * without accessors they are read as `{ value, label, children?, disabled? }`.
 */
export function createFilterCascadeCollection<T>(
  items: T[],
  accessors: FilterCascadeAccessors<T>,
): FilterCascadeCollection<T>;
export function createFilterCascadeCollection(
  items: DefaultItem[],
): FilterCascadeCollection<DefaultItem>;
export function createFilterCascadeCollection<T>(
  ...args: [items: T[], accessors: FilterCascadeAccessors<T>] | [items: DefaultItem[]]
): FilterCascadeCollection<T> | FilterCascadeCollection<DefaultItem> {
  return args.length === 2
    ? { items: args[0], accessors: args[1] }
    : { items: args[0], accessors: defaultAccessors };
}

/** One node of the open levels: the consumer's item plus what the cascade needs about it (DS). */
export interface FilterCascadeNode<T = unknown> {
  value: string;
  label: string;
  /** The consumer's item — on a parent option, the item it picks; absent on the root. */
  data?: T;
  /** The value path from the top level down to this node. */
  path: string[];
  disabled?: boolean;
  children?: FilterCascadeNode<T>[];
  /** Set on a branch whose items are still loading. */
  childrenCount?: number;
  /** The option that picks its level's parent — «Deployment level». */
  isParent?: boolean;
  /** In the search list: the labels of the match's ancestors, top first. */
  trail?: string[];
}

export const PARENT_VALUE = '__filter-cascade-parent__';
export const ROOT_VALUE = '__filter-cascade-root__';
const SEP = '\u0000';

/**
 * A node's kernel key: its whole value path, so a value may repeat across the tree (`api` under
 * every deployment), which the kernel's tree-unique keys need (R27).
 */
export const pathKey = (path: string[]) => path.join(SEP);
export const fromPathKey = (key: string) => key.split(SEP);
/** The kernel path for a consumer path: each prefix's key, top first. */
export const toKernelPath = (path: string[]) =>
  path.map((_, index) => pathKey(path.slice(0, index + 1)));
/** The kernel key of a node: a parent option is the kernel's parent row of its branch. */
export const keyOf = (node: FilterCascadeNode<unknown>) =>
  node.isParent ? parentKey(pathKey(node.path.slice(0, -1))) : pathKey(node.path);

/** @internal A lab collection item: the kernel key as `value`, the consumer item as `data`. */
export interface CascadeItem<T = unknown> extends SelectDataItem {
  data: T;
  path: string[];
  lazy?: boolean;
  children?: CascadeItem<T>[];
}

/** @internal The consumer items under `parent` as lab items, known children folded in. */
export const toCascadeItems = <T>(
  items: T[],
  accessors: FilterCascadeAccessors<T>,
  parent: string[] = [],
): CascadeItem<T>[] =>
  items.map(data => {
    const path = [...parent, accessors.getValue(data)];
    const known = accessors.getChildren?.(data);
    const item: CascadeItem<T> = {
      value: pathKey(path),
      label: accessors.getLabel(data),
      disabled: Boolean(accessors.isDisabled?.(data)),
      data,
      path,
    };
    if (known?.length) item.children = toCascadeItems(known, accessors, path);
    else if (!known && accessors.hasChildren?.(data)) item.lazy = true;
    return item;
  });

/** @internal The lab collection of a FilterCascade collection. */
export const toListCollection = <T>({
  items,
  accessors,
}: FilterCascadeCollection<T>): ListCollection<CascadeItem<T>> =>
  createListCollection({
    items: toCascadeItems(items, accessors),
    hasChildren: item => Boolean(item.lazy),
  });

/**
 * @internal The accessors for the parts, which read the consumer items as `unknown` (the context
 * drops `T`): each reads an item it finds among `items` (at any depth), and nothing for another.
 */
export const eraseAccessors = <T>(
  accessors: FilterCascadeAccessors<T>,
  items: CascadeItem<T>[],
): FilterCascadeAccessors<unknown> => {
  const own = new Map<unknown, { data: T }>();
  const remember = (list: CascadeItem<T>[]) => {
    for (const item of list) {
      own.set(item.data, { data: item.data });
      if (item.children) remember(item.children);
    }
  };
  remember(items);
  const read =
    <R>(get: ((item: T) => R) | undefined) =>
    (item: unknown): R | undefined => {
      const found = own.get(item);
      return found && get ? get(found.data) : undefined;
    };
  const { getChildren, hasChildren, isDisabled, getIcon, getDescription } = accessors;
  return {
    getValue: item => read(accessors.getValue)(item) ?? '',
    getLabel: item => read(accessors.getLabel)(item) ?? '',
    getChildren: getChildren && read(getChildren),
    hasChildren: hasChildren && (item => read(hasChildren)(item) ?? false),
    isDisabled: isDisabled && (item => read(isDisabled)(item) ?? false),
    getIcon: getIcon && read(getIcon),
    getDescription: getDescription && read(getDescription),
  };
};
