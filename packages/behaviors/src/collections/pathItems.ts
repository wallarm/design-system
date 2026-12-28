// A tree as a flat list for a combobox: each leaf keeps its own label, and its
// path and ancestors' labels become keywords, so a query finds any depth while
// a leaf whose own name matches still outranks one found through an ancestor.
import { PATH_SEPARATOR, type PathNode } from '../text/pathSearch';
import type { ListItemData } from './listData';

/**
 * Flattens a tree to its leaves (and branches with `branches`), in tree order, for a combobox's
 * `items`. Each item's `label` is the node's own; `keywords` are the path joined by `separator`
 * (default `PATH_SEPARATOR`), then the ancestors' labels. A node under a disabled one is disabled;
 * a lazy branch with no children yet and a `content` node are left out.
 * @experimental
 */
function pathItems(
  nodes: PathNode[],
  options: { branches?: boolean; separator?: string } = {},
): ListItemData[] {
  const { branches = false, separator = PATH_SEPARATOR } = options;
  const items: ListItemData[] = [];
  const visit = (node: PathNode, labels: string[], disabled: boolean) => {
    if (node.content || (node.lazy && !node.children)) {
      return;
    }
    const off = disabled || !!node.disabled;
    if (!node.children || branches) {
      items.push({
        value: node.value,
        label: node.label,
        keywords: [[...labels, node.label].join(separator), ...labels],
        ...(off && { disabled: true }),
      });
    }
    for (const child of node.children ?? []) {
      visit(child, [...labels, node.label], off);
    }
  };
  for (const node of nodes) {
    visit(node, [], false);
  }
  return items;
}

export { pathItems };
