// The select's items as a tree: each value's node and root-first path, and the checkboxes a
// multiple select shows on branches. Flat items are the zero-depth case: every path is `[value]`.
import type { LoadStatus } from '../../behaviors/trees/lazyChildren';
import { treeCheckedStates } from '../../collections/treeChecked';
import { createTreeCollection } from '../../collections/treeCollection';
import type { PathNode } from '../../text/pathSearch';

export type TreeIndex = Map<string, { node: PathNode; path: string[] }>;

/** Every node by value, in tree order. Values are unique across the tree, as `parent` keys need. */
export function indexTree(nodes: PathNode[]): TreeIndex {
  const index: TreeIndex = new Map();
  const visit = (list: PathNode[], above: string[]) => {
    for (const node of list) {
      const path = [...above, node.value];
      if (!index.has(node.value)) index.set(node.value, { node, path });
      if (node.children) visit(node.children, path);
    }
  };
  visit(nodes, []);
  return index;
}

const PARENT = '__parent__:';
/**
 * The key of branch `branch`'s parent option row (R48): never in the tree or its index.
 * @experimental
 */
export const parentKey = (branch: string) => `${PARENT}${branch}`;
/** @experimental */
export const isParentKey = (key: string) => key.startsWith(PARENT);
/** The branch a parent row stands for; `key` itself for any other key. */
export const ownerOf = (key: string) => (isParentKey(key) ? key.slice(PARENT.length) : key);

/**
 * The root-first path to `value`: `[value]` when the tree does not hold it, `[]` for none. A parent
 * row's ends at it, below its branch.
 */
export const pathIn = (index: TreeIndex, value: string | null): string[] => {
  if (value === null) return [];
  if (isParentKey(value)) return [...pathIn(index, ownerOf(value)), value];
  return index.get(value)?.path ?? [value];
};

// The stored path while it still ends at `value`, so a controlled `highlightedValue` hands back the
// same array on every render and the store does not change each time.
export const keepPath = (stored: string[], value: string | null, items: () => PathNode[]) =>
  (stored.at(-1) ?? null) === value ? stored : pathIn(indexTree(items()), value);

export const isSelected = (value: string[][], key: string) =>
  value.some(path => path.at(-1) === key);

/** A lazy node no load has given children yet (loading, failed or not asked). */
export const isUnloaded = (node: PathNode | undefined) =>
  Boolean(node?.lazy && node.children === undefined);

/**
 * `items` with every loaded lazy node's children in place, the same arrays where nothing changed.
 * Known `children` win over a load; a node loaded empty turns into a leaf (R42), unless `keepEmpty`
 * (a parent row: its level holds only that row, as FilterCascade's).
 */
export function graft(
  items: PathNode[],
  loaded: (value: string) => PathNode[] | undefined,
  keepEmpty = false,
): PathNode[] {
  let changed = false;
  const out = items.map(node => {
    const own = node.children ?? (node.lazy ? loaded(node.value) : undefined);
    if (!own) return node;
    const children = graft(own, loaded, keepEmpty);
    if (children === node.children) return node;
    changed = true;
    return children.length || node.children || keepEmpty
      ? { ...node, children }
      : { ...node, lazy: undefined, children: undefined };
  });
  return changed ? out : items;
}

export type LevelStatus = 'ready' | 'loading' | 'error';
export type OpenLevel = {
  parent: string | null;
  /** `content`: a content node's level, which renders the consumer's content, not `items`. */
  kind: 'items' | 'content';
  items: PathNode[];
  status: LevelStatus;
  /** A branch level's parent option row, shown before `items` whatever the status (R44). */
  parentItem?: PathNode;
};

/**
 * The open levels: the top one, then one per highlighted branch. An unloaded branch's level has no
 * items yet and its load's status (`loading` until it fails). With `parentLabel` every branch level
 * carries its parent row. A highlighted content node opens a `content` level, unless it is
 * `closed` (Escape closed it while its row stays highlighted).
 */
export function openLevels(
  items: PathNode[],
  index: TreeIndex,
  highlighted: string[],
  status: (value: string) => LoadStatus | undefined,
  parentLabel?: (branch: PathNode) => string,
  closed: string | null = null,
): { levels: OpenLevel[] } {
  const levels: OpenLevel[] = [{ parent: null, kind: 'items', items, status: 'ready' }];
  for (const key of highlighted) {
    const node = index.get(key)?.node;
    if (node?.content && !node.children) {
      if (key !== closed) levels.push({ parent: key, kind: 'content', items: [], status: 'ready' });
      continue;
    }
    if (!node || !(node.children || isUnloaded(node))) continue;
    const level: OpenLevel = node.children
      ? { parent: key, kind: 'items', items: node.children, status: 'ready' }
      : {
          parent: key,
          kind: 'items',
          items: [],
          status: status(key) === 'error' ? 'error' : 'loading',
        };
    if (parentLabel) level.parentItem = { value: parentKey(key), label: parentLabel(node) };
    levels.push(level);
  }
  return { levels };
}

export type CheckState = 'checked' | 'indeterminate' | 'unchecked';

/**
 * An item's checkbox. Multiple: from the selected paths' leaves (`leaf` strategy), so a branch is
 * mixed while only some of its leaves are; kept while the tree and the value stay the same.
 */
export function createChecks() {
  let last: { index: TreeIndex; value: string[][]; read: (key: string) => unknown } | undefined;
  return (index: TreeIndex, value: string[][], multiple: boolean, key: string): CheckState => {
    if (multiple) {
      if (last?.index !== index || last.value !== value) {
        const tree = createTreeCollection(
          [...index.values()].map(({ path }) => ({
            key: path.at(-1) ?? '',
            parent: path.at(-2) ?? null,
          })),
        );
        const leaves = value.map(path => path.at(-1) ?? '');
        last = { index, value, read: treeCheckedStates(tree, leaves) };
      }
      const state = last.read(key);
      if (state === 'indeterminate') return state;
      if (state === true) return 'checked';
    }
    return isSelected(value, key) ? 'checked' : 'unchecked';
  };
}
