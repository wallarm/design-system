// The select's items as a tree: each value's node and root-first path, and the checkboxes a
// multiple select shows on branches. Flat items are the zero-depth case: every path is `[value]`.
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
export const keepPath = (stored: string[], value: string | null, items: PathNode[]) =>
  (stored.at(-1) ?? null) === value ? stored : pathIn(indexTree(items), value);

export const isSelected = (value: string[][], key: string) =>
  value.some(path => path.at(-1) === key);

/** The open levels: the top one, then one per highlighted branch. */
export const openLevels = (items: PathNode[], index: TreeIndex, highlighted: string[]) => ({
  levels: [
    { parent: null, items },
    ...highlighted.flatMap(key => {
      const children = index.get(key)?.node.children;
      return children ? [{ parent: key, items: children }] : [];
    }),
  ],
});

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
