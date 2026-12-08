import type { TreeItemData, TreeReorderRow } from '@wallarm-org/behaviors';

/** A folder has `children` (maybe empty); a rule has none. */
export type ReorderTreeNode = TreeItemData;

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

/** Every node, parents first, for an agent's item list. */
export const allNodes = (nodes: readonly ReorderTreeNode[]): ReorderTreeNode[] =>
  nodes.flatMap(node => [node, ...allNodes(node.children ?? [])]);

/** The tree as `createTreeReorder` rows: every node in reading order with its depth. */
export const toRows = (nodes: readonly ReorderTreeNode[], depth = 0): TreeReorderRow[] =>
  nodes.flatMap(node => [{ key: node.value, depth }, ...toRows(node.children ?? [], depth + 1)]);

/** The rows back as a tree. A rule that rows went under becomes a folder; a folder that lost them stays one. */
export function toTree(
  rows: readonly TreeReorderRow[],
  byId: Readonly<Record<string, ReorderTreeNode>>,
): ReorderTreeNode[] {
  const top: ReorderTreeNode[] = [];
  const levels: ReorderTreeNode[][] = [top];
  rows.forEach((row, at) => {
    const { children, ...node } = byId[row.key] ?? { value: row.key, label: row.key };
    const next: ReorderTreeNode =
      children || (rows[at + 1]?.depth ?? -1) > row.depth ? { ...node, children: [] } : node;
    levels[row.depth]?.push(next);
    if (next.children) levels[row.depth + 1] = next.children;
  });
  return top;
}

/**
 * The rows that show, in order: inside a closed folder only the row being moved shows, as in
 * UI SDK's file tree example.
 */
export function shownRows(
  rows: readonly TreeReorderRow[],
  byId: Readonly<Record<string, ReorderTreeNode>>,
  expanded: readonly string[],
  moving: string | undefined,
): ReorderTreeRow[] {
  const parents: string[] = [];
  const sizes = new Map<string | null, number>();
  const placed = rows.map(row => {
    parents[row.depth] = row.key;
    const parent = row.depth ? (parents[row.depth - 1] ?? null) : null;
    const index = sizes.get(parent) ?? 0;
    sizes.set(parent, index + 1);
    return { row, parent, index };
  });
  let closed = Infinity;
  return placed
    .filter(({ row }) => {
      if (row.depth <= closed) closed = Infinity;
      if (row.depth > closed) return row.key === moving;
      if (!expanded.includes(row.key)) closed = row.depth;
      return true;
    })
    .map(({ row, parent, index }) => ({
      item: byId[row.key] ?? { value: row.key, label: row.key },
      parent,
      level: row.depth + 1,
      index,
      size: sizes.get(parent) ?? 1,
    }));
}
