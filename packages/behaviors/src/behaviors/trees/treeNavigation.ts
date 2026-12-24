import type { TreeRow } from '../../collections/treeCollection';
import { isComposing } from '../../kernel/events';
import { targetElement } from '../../kernel/narrow';
import type { RovingFocus } from '../focus-and-keys/rovingFocus';
import type { Disclosure } from '../motion/disclosure';

/** @experimental */
export interface TreeNavigationOptions {
  /** The tree's roving focus, keyed by `item.value`: the rendered rows, or its `items` data. */
  roving: RovingFocus;
  /** The rows that show now, in order (`visibleTreeRows(items, expanded)`). */
  rows: () => TreeRow[];
  /** The open branches. */
  expanded: Disclosure;
}

/** @experimental */
export interface TreeNavigation {
  /**
   * Handles a key pressed in a row (APG tree): Right opens a closed branch or moves to its first
   * child, Left closes an open branch or moves to the parent, `*` opens every sibling branch,
   * Up/Down/Home/End move through the visible rows without wrapping. Any other key goes to
   * `roving.keydown` (typeahead). Returns the key focus moved to, or the row a key opened or closed.
   */
  keydown(event: KeyboardEvent): string | undefined;
}

const isBranch = (row: TreeRow) => row.item.children !== undefined;

/**
 * Keyboard for a tree on top of roving focus and a disclosure of open branches. Moves go through
 * `rows()`, so a row that is mounted but hidden under a closed branch is never stepped into, and
 * rows added after a branch opens are reachable as soon as they render.
 *
 * The Tree primitive's flat mode (`items`) runs on it: rows render flat from `visibleTreeRows`,
 * collapsed children unmount, and roving's `items` are the visible rows. Every move goes through
 * `roving.focus`, so in that data mode a row that isn't mounted (a virtualized window) is revealed
 * and takes focus once it renders. Without roving data, typeahead (any other key, via
 * `roving.keydown`) searches every registered row, not `rows()`, so a row kept mounted under a
 * closed branch would match. Register each row with `fallback: row.parent` so a focused row that
 * is removed hands focus to its parent.
 * @experimental
 */
export function createTreeNavigation(options: TreeNavigationOptions): TreeNavigation {
  const { roving, expanded } = options;

  const focus = (key: string | undefined) =>
    key !== undefined && roving.focus(key) ? key : undefined;

  // The first row from `from` on, stepping by `step`, that roving can focus.
  function focusFrom(rows: TreeRow[], from: number, step: 1 | -1) {
    for (let index = from; index >= 0; index += step) {
      const row = rows[index];
      if (!row) break;
      const key = row.item.value;
      if (roving.focus(key)) return key;
    }
    return;
  }

  function handle(event: KeyboardEvent, key: string): string | undefined {
    const rows = options.rows();
    const at = rows.findIndex(row => row.item.value === key);
    const row = rows[at];
    if (!row) return undefined;
    const target = targetElement(event);
    const rtl = !!target && getComputedStyle(target).direction === 'rtl';
    const open = isBranch(row) && expanded.isOpen(key);
    switch (event.key) {
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        if (!isBranch(row)) return undefined;
        if (!open) return expanded.open(key, event, 'list-navigation') ? key : undefined;
        // The first child that takes focus (a disabled first child is skipped).
        for (const child of rows) {
          if (child.parent === key && roving.focus(child.item.value)) return child.item.value;
        }
        return undefined;
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        if (open) return expanded.close(key, event, 'list-navigation') ? key : undefined;
        return focus(row.parent ?? undefined);
      case '*': {
        // One change for all of them: a controlled `expanded` would drop all but the last of
        // several opens made before the parent re-renders.
        const siblings = rows.filter(other => other.parent === row.parent && isBranch(other));
        expanded.open(
          siblings.map(other => other.item.value),
          event,
          'list-navigation',
        );
        return key;
      }
      case 'ArrowDown':
        return focusFrom(rows, at + 1, 1);
      case 'ArrowUp':
        return focusFrom(rows, at - 1, -1);
      case 'Home':
        return focusFrom(rows, 0, 1);
      case 'End':
        return focusFrom(rows, rows.length - 1, -1);
      default:
        return roving.keydown(event);
    }
  }

  return {
    keydown(event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (isComposing(event)) return;
      const key = roving.keyOf(event.target);
      if (key === undefined) return;
      const result = handle(event, key);
      if (result !== undefined) event.preventDefault();
      return result;
    },
  };
}
