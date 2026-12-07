import type { TreeItemData } from '@wallarm-org/behaviors';

/** A folder has `children` (maybe empty); a rule has none. */
export type ReorderTreeNode = TreeItemData;

export type DropPosition = 'before' | 'after' | 'inside';

export interface ReorderTreeRow {
  item: ReorderTreeNode;
  parent: string | null;
  level: number;
  /** The place among its siblings, from 0. */
  index: number;
  /** How many siblings it has, itself included. */
  size: number;
}

export const isFolder = (node: ReorderTreeNode) => Array.isArray(node.children);

/** The rows that show with `expanded` open, in order. */
export function visibleRows(nodes: readonly ReorderTreeNode[], expanded: readonly string[]) {
  const rows: ReorderTreeRow[] = [];
  const walk = (list: readonly ReorderTreeNode[], parent: string | null, level: number) =>
    list.forEach((item, index) => {
      rows.push({ item, parent, level, index, size: list.length });
      if (item.children && expanded.includes(item.value))
        walk(item.children, item.value, level + 1);
    });
  walk(nodes, null, 1);
  return rows;
}

export interface Location {
  node: ReorderTreeNode;
  parent: ReorderTreeNode | null;
  siblings: readonly ReorderTreeNode[];
  index: number;
}

export function locate(
  nodes: readonly ReorderTreeNode[],
  id: string,
  parent: ReorderTreeNode | null = null,
): Location | undefined {
  for (const [index, node] of nodes.entries()) {
    if (node.value === id) return { node, parent, siblings: nodes, index };
    const found = node.children && locate(node.children, id, node);
    if (found) return found;
  }
  return undefined;
}

/** Every node, parents first, for an agent's item list. */
export const allNodes = (nodes: readonly ReorderTreeNode[]): ReorderTreeNode[] =>
  nodes.flatMap(node => [node, ...allNodes(node.children ?? [])]);

const contains = (node: ReorderTreeNode, id: string): boolean =>
  node.value === id || (node.children ?? []).some(child => contains(child, id));

const without = (nodes: readonly ReorderTreeNode[], id: string): ReorderTreeNode[] =>
  nodes
    .filter(node => node.value !== id)
    .map(node => (node.children ? { ...node, children: without(node.children, id) } : node));

const insert = (
  nodes: readonly ReorderTreeNode[],
  parent: string | null,
  index: number,
  item: ReorderTreeNode,
): ReorderTreeNode[] => {
  if (parent === null) return [...nodes.slice(0, index), item, ...nodes.slice(index)];
  return nodes.map(node =>
    node.value === parent
      ? {
          ...node,
          children: [
            ...(node.children ?? []).slice(0, index),
            item,
            ...(node.children ?? []).slice(index),
          ],
        }
      : node.children
        ? { ...node, children: insert(node.children, parent, index, item) }
        : node,
  );
};

/**
 * `nodes` with `id` moved before, after or into `target`, or undefined when that move is
 * impossible (into itself, into a rule) or changes nothing.
 */
export function moveNode(
  nodes: readonly ReorderTreeNode[],
  id: string,
  target: string,
  position: DropPosition,
): ReorderTreeNode[] | undefined {
  const from = locate(nodes, id);
  const to = locate(nodes, target);
  if (!from || !to || contains(from.node, target)) return undefined;
  if (position === 'inside' && !isFolder(to.node)) return undefined;
  const rest = without(nodes, id);
  let next: ReorderTreeNode[];
  if (position === 'inside') {
    next = insert(rest, target, locate(rest, target)?.node.children?.length ?? 0, from.node);
  } else {
    const at = locate(rest, target);
    if (!at) return undefined;
    next = insert(
      rest,
      at.parent?.value ?? null,
      at.index + (position === 'after' ? 1 : 0),
      from.node,
    );
  }
  const moved = locate(next, id);
  return moved && moved.parent?.value === from.parent?.value && moved.index === from.index
    ? undefined
    : next;
}
