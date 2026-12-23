// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Moving focus through a grid of cells by row and column, as WAI-ARIA's grid
// pattern asks: arrows move a cell, Home and End to the row's ends, Control
// with them to the grid's corners, Page Up and Page Down a page of rows. It
// works by index, not by element, so a grid that renders only the rows in
// view, through `createVirtualizer`, moves to rows that aren't rendered yet:
// `reveal` scrolls them in and focus lands once their cell binds.

import { isRTL } from '../../kernel/env';
import { isRecord, prop } from '../../kernel/narrow';
import { fieldEntry } from '../../kernel/store';
import type { FieldOf, PrimitiveContext } from '../../kernel/types';
import { watchMoveWait } from './moveWait';

/**
 * A cell, by its row and column index from 0.
 * @experimental
 */
interface GridCell {
  row: number;
  col: number;
}

/**
 * Why the active cell moved: a key, a press on a cell, or a call from code.
 * @experimental
 */
type GridFocusReason = 'list-navigation' | 'item-press' | 'imperative';

/**
 * How `createGridFocus` reads the grid.
 * @experimental
 */
type GridFocusOptions<State extends object> = {
  /** The state key that holds the active `GridCell`, or `null` before the grid is entered. */
  key: FieldOf<State, GridCell | null>;
  /** How many rows the grid has, header rows included when they hold cells. */
  rows: () => number;
  /** How many columns. */
  cols: () => number;
  /** How many rows Page Up and Page Down move, usually how many show. @defaultValue 10 */
  pageSize?: () => number;
  /** Cells that can't take focus, skipped by the arrows and by the tab stop before the grid is entered. */
  disabled?: (cell: GridCell) => boolean;
  /**
   * Shows a cell that may not be rendered, like `virtualizer.scrollToIndex(cell.row)`,
   * before focus moves to it.
   */
  reveal?: (cell: GridCell) => void;
  /** Runs after the active cell moves, with the cell it left. */
  onMove?: (
    cell: GridCell,
    details: {
      from: GridCell | null;
      reason: GridFocusReason;
      event?: Event;
      shift: boolean;
    },
  ) => void;
};

// A cell's row and column, as a cell part's props or the active cell in the state hold them.
const isCell = (value: unknown): value is GridCell =>
  isRecord(value) && typeof value.row === 'number' && typeof value.col === 'number';

const sameCell = (a: GridCell | null | undefined, b: GridCell | null | undefined) =>
  !!a && !!b && a.row === b.row && a.col === b.col;

/**
 * Gives a grid one tab stop and moves it by row and column. Call it once in
 * `api`, keep it on the api, and wire the cell slot:
 *
 * ```ts
 * grid: { role: 'grid' },
 * cell: {
 *   props: slotProps<{ value: string; row: number; col: number }>({ value: true, row: 'number', col: 'number' }),
 *   role: 'gridcell',
 *   focus: 'roving',
 *   attrs: (state, { props, api }) => ({ tabIndex: api.grid.tabIndex(state, props) }),
 *   on: {
 *     keydown: (event, { api }) => api.grid.keydown(event),
 *     pointerdown: (event, { api, props }) => api.grid.focus(props, { reason: 'item-press', event }),
 *   },
 *   bind: (el, { api, props }) => api.grid.bind(el, props),
 * },
 * ```
 *
 * Render each cell with its own `value`, like `"1:2"`, so the primitive can tell
 * the cells apart. Shift with a move is reported in `onMove`, so a grid can
 * extend a range selection from it.
 * @experimental
 */
function createGridFocus<State extends object>(
  context: Pick<PrimitiveContext<unknown, State>, 'store' | 'options' | 'parts'> &
    Partial<Pick<PrimitiveContext<unknown, State>, 'onConnect'>>,
  options: GridFocusOptions<State>,
) {
  const { store } = context;
  // The active cell, which the state holds under `options.key`.
  const cellIn = (state: State) => {
    const cell = prop(state, options.key);
    return isCell(cell) ? cell : null;
  };
  // `GridFocusOptions.key` names a `GridCell | null` field of the state, written by name.
  const setActive = (cell: GridCell | null) =>
    store.set(fieldEntry<State, GridCell | null>(options.key, cell));
  // Each element that joined, with the cell it joined as.
  const cells = new Map<HTMLElement, GridCell>();
  const active = () => cellIn(store.get());
  // The cell to focus once it binds, when it wasn't rendered as focus moved to it.
  let pending: GridCell | null = null;
  let unwatchMove: (() => void) | undefined;
  // Ours: a disconnect stands in for UI SDK's `onDestroy`.
  context.onConnect?.(() => () => {
    unwatchMove?.();
    pending = null;
  });
  // Kept until state or options change, so rendering every cell scans the grid once. Ours: the
  // store's state, as a part renders from a copy of it made anew.
  let first:
    | {
        state: State;
        options: unknown;
        rows: number;
        cols: number;
        cell: GridCell | null;
      }
    | undefined;

  const allowed = (cell: GridCell) =>
    cell.row >= 0 &&
    cell.col >= 0 &&
    cell.row < options.rows() &&
    cell.col < options.cols() &&
    !options.disabled?.(cell);

  function firstAllowed() {
    const state = store.get();
    const rows = options.rows();
    const cols = options.cols();
    const current = context.options();
    if (
      first?.state === state &&
      first.options === current &&
      first.rows === rows &&
      first.cols === cols
    ) {
      return first.cell;
    }
    let cell: GridCell | null = null;
    for (let row = 0; row < rows && !cell; row++) {
      for (let col = 0; col < cols && !cell; col++) {
        if (allowed({ row, col })) {
          cell = { row, col };
        }
      }
    }
    first = { state, options: current, rows, cols, cell };
    return cell;
  }

  // The nearest allowed cell from `cell` going by `dr`, `dc`, or `cell` itself.
  function step(cell: GridCell, dr: number, dc: number) {
    let next = { row: cell.row + dr, col: cell.col + dc };
    while (
      next.row >= 0 &&
      next.col >= 0 &&
      next.row < options.rows() &&
      next.col < options.cols()
    ) {
      if (allowed(next)) {
        return next;
      }
      next = { row: next.row + dr, col: next.col + dc };
    }
    return cell;
  }

  // The grid's first allowed cell, or its last, searched row by row, since a
  // year grid's last row or a month's first may not be full.
  function end(forward: boolean) {
    const rows = options.rows();
    const col = forward ? -1 : options.cols();
    for (let i = 0; i < rows; i++) {
      const row = forward ? i : rows - 1 - i;
      const cell = step({ row, col }, 0, forward ? 1 : -1);
      if (cell.col !== col) {
        return cell;
      }
    }
  }

  // A cell whose part's props hold its row and column moves as they do, since a
  // keyed cell can move and keep its element without binding again. Ours: by as
  // much as they moved since it joined, so a cell joined at a place of its own,
  // like under a header row, stays there. Any other element stays where it joined.
  const propsOf = (el: HTMLElement) => {
    for (const part of context.parts()) {
      const { props } = part;
      if (part.el === el && isCell(props)) {
        return { row: props.row, col: props.col };
      }
    }
  };
  const joinedAt = new Map<HTMLElement, GridCell>();
  function places() {
    const rendered = new Map(cells);
    for (const part of context.parts()) {
      const { props } = part;
      const place = cells.get(part.el);
      if (place && isCell(props)) {
        const from = joinedAt.get(part.el) ?? place;
        rendered.set(part.el, {
          row: place.row + props.row - from.row,
          col: place.col + props.col - from.col,
        });
      }
    }
    return rendered;
  }

  // Where a joined cell's element is now: `undefined` for any other target.
  function placeOf(el: EventTarget | null) {
    for (const [cellEl, place] of places()) if (cellEl === el) return place;
    return undefined;
  }

  // The newest join wins.
  function elementAt(cell: GridCell) {
    let found: HTMLElement | undefined;
    for (const [el, place] of places()) {
      if (sameCell(place, cell)) {
        found = el;
      }
    }
    return found;
  }

  function focusElement(cell: GridCell, before: GridCell | null = null) {
    unwatchMove?.();
    const el = elementAt(cell);
    if (el?.isConnected) {
      pending = null;
      if (el.ownerDocument.activeElement !== el) {
        el.focus({ preventScroll: false });
      }
      return;
    }
    pending = cell;
    const from = typeof document === 'undefined' ? null : document.activeElement;
    // A move given up puts the tab stop back where it was, unless focus went to
    // another cell, or a key pressed on a cell moves on from the waiting one.
    unwatchMove = watchMoveWait(from, (target, event) => {
      if (pending !== cell) return;
      pending = null;
      const onCell = event?.type === 'keydown' ? event.target : target;
      if (sameCell(active(), cell) && !placeOf(onCell)) {
        setActive(before && elementAt(before)?.isConnected ? before : null);
      }
    });
  }

  const api = {
    /** The active cell, which has the tab stop. */
    active,
    /**
     * `0` for the active cell, else `-1`, for a `tabIndex` attribute. Before
     * the grid is entered, the first cell that isn't disabled has it, row by row.
     */
    tabIndex(state: State, cell: GridCell) {
      return sameCell(cellIn(state) ?? firstAllowed(), cell) ? 0 : -1;
    },
    /** Whether a cell is the active one. */
    isActive(state: State, cell: GridCell) {
      return sameCell(cellIn(state), cell);
    },
    /** Where a joined cell's element is now, like the one under a dragging pointer. */
    placeOf,
    /** Joins a rendered cell, so focus can reach it. Return its cleanup from the slot's `bind`. */
    bind(el: HTMLElement, cell: GridCell) {
      // Joins again at the end, so the newest join wins in elementAt.
      cells.delete(el);
      cells.set(el, { row: cell.row, col: cell.col });
      const props = propsOf(el);
      if (props) joinedAt.set(el, props);
      else joinedAt.delete(el);
      if (sameCell(pending, cell)) {
        queueMicrotask(() => sameCell(pending, cell) && focusElement(cell));
      }
      return () => {
        cells.delete(el);
        joinedAt.delete(el);
      };
    },
    /** Makes a cell active and focuses it, scrolling it in through `reveal` first. */
    focus(
      cell: GridCell,
      details: { reason: GridFocusReason; event?: Event | undefined; shift?: boolean } = {
        reason: 'imperative',
      },
    ) {
      if (!allowed(cell)) {
        return false;
      }
      const from = active();
      if (!sameCell(from, cell)) {
        setActive({ row: cell.row, col: cell.col });
      }
      options.reveal?.(cell);
      focusElement(cell, from);
      if (!sameCell(from, cell)) {
        options.onMove?.(cell, {
          from,
          reason: details.reason,
          event: details.event,
          shift: !!details.shift,
        });
      }
      return true;
    },
    /**
     * Handles a key pressed in the grid and returns whether it moved. Arrows
     * move a cell, flipped left to right in right-to-left text; Home and End
     * go to the row's ends, or with Control (Command on a Mac) the grid's;
     * Page Up and Page Down move `pageSize` rows.
     */
    keydown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey) {
        return false;
      }
      const from = active() ?? firstAllowed();
      if (!from) {
        return false;
      }
      const rtl = event.target instanceof Element && isRTL(event.target);
      const page = options.pageSize?.() ?? 10;
      const last = { row: options.rows() - 1, col: options.cols() - 1 };
      let to: GridCell | undefined;
      const ctrl = event.ctrlKey || event.metaKey;
      if (event.key === 'ArrowUp' && !ctrl) {
        to = step(from, -1, 0);
      } else if (event.key === 'ArrowDown' && !ctrl) {
        to = step(from, 1, 0);
      } else if (event.key === 'ArrowLeft' && !ctrl) {
        to = step(from, 0, rtl ? 1 : -1);
      } else if (event.key === 'ArrowRight' && !ctrl) {
        to = step(from, 0, rtl ? -1 : 1);
      } else if (event.key === 'Home') {
        to = ctrl ? end(true) : step({ row: from.row, col: -1 }, 0, 1);
      } else if (event.key === 'End') {
        to = ctrl ? end(false) : step({ row: from.row, col: last.col + 1 }, 0, -1);
      } else if (event.key === 'PageUp') {
        to = step({ row: Math.max(0, from.row - page) + 1, col: from.col }, -1, 0);
      } else if (event.key === 'PageDown') {
        to = step({ row: Math.min(last.row, from.row + page) - 1, col: from.col }, 1, 0);
      }
      if (!to) {
        return false;
      }
      event.preventDefault();
      return api.focus(to, {
        reason: 'list-navigation',
        event,
        shift: event.shiftKey,
      });
    },
  };
  return api;
}

/**
 * What `createGridFocus` returns.
 * @experimental
 */
type GridFocus = ReturnType<typeof createGridFocus>;

export {
  createGridFocus,
  type GridCell,
  type GridFocus,
  type GridFocusOptions,
  type GridFocusReason,
  isRTL,
};
