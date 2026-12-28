import { createContext, type ReactNode, useContext } from 'react';

import { isParentKey, type PathMatch, type PathNode } from '@wallarm-org/behaviors';
import { useSelectLevels, useSelectState } from '@wallarm-org/behaviors/react';

import { useSelectContext } from '../Select/SelectContext';
import {
  type FilterCascadeAccessors,
  type FilterCascadeNode,
  fromPathKey,
  PARENT_VALUE,
  pathKey,
  ROOT_VALUE,
} from './lib';

export interface FilterCascadeContextValue {
  accessors: FilterCascadeAccessors<unknown>;
  /** Attribute name: the trigger text, its aria-label, «Clear {label}», «Search {label}». */
  label: string;
  /** The picked path, top level first; `[]` while unset. */
  value: string[];
  /** Clears the path (`clear-press`). */
  clear: (event?: MouseEvent | KeyboardEvent) => void;
  query: string;
  setQuery: (query: string) => void;
  /** Whether the top level is long enough for `FilterCascadeSearch` to render. */
  isSearchable: boolean;
  disabled: boolean;
}

export const FilterCascadeContext = createContext<FilterCascadeContextValue | null>(null);

export const useFilterCascadeContext = (): FilterCascadeContextValue => {
  const context = useContext(FilterCascadeContext);
  if (!context) throw new Error('FilterCascade parts must be rendered inside <FilterCascade>');
  return context;
};

/** What `FilterCascadeContent` pins into the top-level panel: the search above, sections below. */
export interface PanelSlots {
  header: ReactNode[];
  footer: ReactNode[];
}

export const PanelSlotsContext = createContext<PanelSlots>({ header: [], footer: [] });

/** One option as a level lists it: the node and where it sits in the tree. */
export interface FilterCascadeEntry<T = unknown> {
  node: FilterCascadeNode<T>;
  indexPath: number[];
  /** The value path down to this node (a parent option's ends at its marker). */
  value: string[];
}

/** One open level: the node whose children it lists, and those children. */
export interface FilterCascadeLevelData<T = unknown> extends FilterCascadeEntry<T> {
  /** 0 for the top level. */
  depth: number;
  /** The level's options, without the parent option. */
  items: FilterCascadeEntry<T>[];
  /** The option that picks the level's parent — present when the root has `parentLabel`. */
  parentItem?: FilterCascadeEntry<T>;
  /** Lazy items still on their way, or the error they failed with. */
  status: 'ready' | 'loading' | 'error';
}

export interface UseFilterCascadeResult<T = unknown> {
  /** The open levels, top first: the top level, then one per highlighted branch. */
  levels: FilterCascadeLevelData<T>[];
  /** The picked path's nodes, top level first. */
  path: FilterCascadeNode<T>[];
  query: string;
  /** The search is showing every match as one list (the only level). */
  isSearchList: boolean;
  /** The search matched nothing. */
  isEmpty: boolean;
  clear: () => void;
}

/** The consumer item a lab item carries (`CascadeItem.data`); the context has no `T` to give it. */
const dataOfItem = (item: object | undefined): unknown =>
  item && 'data' in item ? item.data : undefined;

const ROOT: FilterCascadeNode = { value: ROOT_VALUE, label: '', path: [] };
const searchResults = (_state: unknown, api: { results(): PathMatch[] | undefined }) =>
  api.results();

/** @internal The kernel tree's node as a FilterCascade node, its consumer item from `itemOf`. */
const useNodeOf = () => {
  const { itemOf } = useSelectContext();
  const dataOf = (key: string) => dataOfItem(itemOf(key));
  const nodeOf = (node: PathNode): FilterCascadeNode => {
    const path = fromPathKey(node.value);
    return {
      value: path.at(-1) ?? '',
      label: node.label,
      data: dataOf(node.value),
      path,
      disabled: node.disabled,
      children: node.children?.map(nodeOf),
      childrenCount: node.lazy && !node.children ? 0 : undefined,
    };
  };
  return { nodeOf, dataOf };
};

/** @internal The picked path's nodes, top first; stops at the first one not known (yet). */
export const usePathNodes = (value: string[]): FilterCascadeNode[] => {
  const { itemOf } = useSelectContext();
  const nodes: FilterCascadeNode[] = [];
  for (let index = 0; index < value.length; index++) {
    const path = value.slice(0, index + 1);
    const item = itemOf(pathKey(path));
    if (!item) break;
    nodes.push({ value: path.at(-1) ?? '', label: item.label, data: dataOfItem(item), path });
  }
  return nodes;
};

/**
 * What custom levels render from: the open levels, top first. `FilterCascadeLevels` maps them for
 * you; reach for this to render something around them. The consumer items come as `unknown`:
 * the context can't carry their type, so narrow `node.data` where you read it.
 */
export const useFilterCascade = (): UseFilterCascadeResult => {
  const { value, query, clear } = useFilterCascadeContext();
  const { levels: open } = useSelectLevels();
  const matches = useSelectState(searchResults);
  const { nodeOf, dataOf } = useNodeOf();
  const { itemOf } = useSelectContext();
  const path = usePathNodes(value);

  const levels: FilterCascadeLevelData[] = [];
  if (matches) {
    // The search list (searchIn 'all'): one level of the matches, each a leaf with its trail.
    const items = matches.map((match, index) => {
      const own = fromPathKey(match.value);
      const node: FilterCascadeNode = {
        value: match.value,
        label: match.labels.at(-1) ?? '',
        data: dataOf(match.value),
        path: own,
        trail: match.labels.slice(0, -1),
      };
      return { node, indexPath: [index], value: own };
    });
    levels.push({ node: ROOT, indexPath: [], value: [], depth: 0, items, status: 'ready' });
  } else {
    let above: { indexPath: number[]; keys: string[] } = { indexPath: [], keys: [] };
    for (const [depth, level] of open.entries()) {
      // A content level is the lab Select's; FilterCascade has none.
      if (level.kind !== 'items') break;
      const indexPath =
        level.parent === null ? [] : [...above.indexPath, above.keys.indexOf(level.parent)];
      const branchPath = level.parent === null ? [] : fromPathKey(level.parent);
      const node: FilterCascadeNode =
        level.parent === null
          ? ROOT
          : {
              value: branchPath.at(-1) ?? '',
              label: itemOf(level.parent)?.label ?? '',
              data: dataOf(level.parent),
              path: branchPath,
            };
      const rows = [...(level.parentItem ? [level.parentItem] : []), ...level.items];
      const entries = rows.map((row, index): FilterCascadeEntry => {
        const own: FilterCascadeNode = isParentKey(row.value)
          ? {
              value: PARENT_VALUE,
              label: row.label,
              data: dataOf(level.parent ?? ''),
              path: [...branchPath, PARENT_VALUE],
              isParent: true,
            }
          : nodeOf(row);
        return { node: own, indexPath: [...indexPath, index], value: own.path };
      });
      levels.push({
        node,
        indexPath,
        value: branchPath,
        depth,
        items: entries.filter(entry => !entry.node.isParent),
        parentItem: entries.find(entry => entry.node.isParent),
        status: level.status,
      });
      above = { indexPath, keys: rows.map(row => row.value) };
    }
  }

  return {
    levels,
    path,
    query,
    isSearchList: matches !== undefined,
    isEmpty: query.trim() !== '' && (levels[0]?.items.length ?? 0) === 0,
    clear,
  };
};
