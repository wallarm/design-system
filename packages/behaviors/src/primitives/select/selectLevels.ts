// The select's items as a tree: each value's node and root-first path, and the checkboxes a
// multiple select shows on branches. Flat items are the zero-depth case: every path is `[value]`.
import type { LoadStatus } from '../../behaviors/lazyChildren';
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

/** The root-first path to `value`: `[value]` when the tree does not hold it, `[]` for none. */
export const pathIn = (index: TreeIndex, value: string | null): string[] =>
  value === null ? [] : (index.get(value)?.path ?? [value]);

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
 * Known `children` win over a load; a node loaded empty turns into a leaf (R42).
 */
export function graft(
  items: PathNode[],
  loaded: (value: string) => PathNode[] | undefined,
): PathNode[] {
  let changed = false;
  const out = items.map(node => {
    const own = node.children ?? (node.lazy ? loaded(node.value) : undefined);
    if (!own) return node;
    const children = graft(own, loaded);
    if (children === node.children) return node;
    changed = true;
    return children.length || node.children
      ? { ...node, children }
      : { ...node, lazy: undefined, children: undefined };
  });
  return changed ? out : items;
}

export type LevelStatus = 'ready' | 'loading' | 'error';
export type OpenLevel = { parent: string | null; items: PathNode[]; status: LevelStatus };

/**
 * The open levels: the top one, then one per highlighted branch. An unloaded branch's level has no
 * items yet and its load's status (`loading` until it fails).
 */
export function openLevels(
  items: PathNode[],
  index: TreeIndex,
  highlighted: string[],
  status: (value: string) => LoadStatus | undefined,
): { levels: OpenLevel[] } {
  const levels: OpenLevel[] = [{ parent: null, items, status: 'ready' }];
  for (const key of highlighted) {
    const node = index.get(key)?.node;
    if (node?.children) levels.push({ parent: key, items: node.children, status: 'ready' });
    else if (isUnloaded(node)) {
      levels.push({
        parent: key,
        items: [],
        status: status(key) === 'error' ? 'error' : 'loading',
      });
    }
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
