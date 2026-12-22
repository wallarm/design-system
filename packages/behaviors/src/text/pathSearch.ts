// Search over a tree of items that keeps each match's place: the matches come
// back as a flat list in tree order, each with the values and labels of its
// path from the root, so a result row can say where it lives
// ("Europe › Amsterdam"). Matching is `matchRanges`, folded the user's way.
import { matchRanges } from './match';

/**
 * One node of a tree to search: a leaf, or a branch with `children`.
 * @stable
 */
interface PathNode {
  value: string;
  label: string;
  disabled?: boolean;
  children?: PathNode[];
  /** A branch whose children are unknown until a load gives them; known `children` win. */
  lazy?: true;
  /**
   * A select's content node: no children, it opens a level of arbitrary content (a custom range)
   * whose value the content commits. Search never matches it: it has no value to pick.
   */
  content?: true;
  /**
   * A select's alias row: it stands for the item of this value (another row), as a "Selected"
   * section repeats the picked items on top. It highlights as its own row, and reads and toggles
   * that item's selection; its own value is never selected. Search never matches it.
   */
  alias?: string;
  /**
   * A select's sentinel row, like "All": picking it clears the value, and it reads checked while
   * nothing is selected. Its own value is never selected, so a form never submits it. Search never
   * matches it.
   */
  clears?: true;
}

/**
 * A node the query matched: its value, the values and labels from the root down to
 * it, and the `[start, end)` ranges of its own label that matched.
 * @stable
 */
interface PathMatch {
  value: string;
  path: string[];
  labels: string[];
  ranges: [number, number][];
}

/**
 * Joins a match's ancestor labels for display, as FilterCascade does.
 * @stable
 */
const PATH_SEPARATOR = ' › ';

/**
 * Leaves (and branches when `branches`) whose label matches, in tree order, each with
 * root-first path. Disabled nodes are matched and searched through, as FilterCascade does.
 * @stable
 */
function pathSearch(
  nodes: PathNode[],
  query: string,
  opts: {
    mode?: 'contains' | 'startsWith';
    branches?: boolean;
    match?: (label: string, node: PathNode) => boolean;
  } = {},
): PathMatch[] {
  if (!query.trim()) {
    return [];
  }
  const { mode = 'contains', branches = false, match } = opts;
  const found: PathMatch[] = [];
  const visit = (node: PathNode, path: string[], labels: string[]) => {
    const here = [...path, node.value];
    const hereLabels = [...labels, node.label];
    const isBranch = node.children !== undefined;
    if ((!isBranch || branches) && !node.content && node.alias === undefined && !node.clears) {
      const ranges = matchRanges(node.label, query, mode);
      if (match ? match(node.label, node) : ranges.length > 0) {
        found.push({
          value: node.value,
          path: here,
          labels: hereLabels,
          ranges: ranges.map(({ start, end }) => [start, end]),
        });
      }
    }
    for (const child of node.children ?? []) {
      visit(child, here, hereLabels);
    }
  };
  for (const node of nodes) {
    visit(node, [], []);
  }
  return found;
}

export { PATH_SEPARATOR, type PathMatch, type PathNode, pathSearch };
