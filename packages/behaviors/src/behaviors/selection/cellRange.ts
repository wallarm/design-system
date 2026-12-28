// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Selecting a rectangle of cells, as a spreadsheet does: Shift with the arrows
// grows it from the active cell, a drag paints it, Shift with a click
// stretches it, and Control or Shift with Space takes whole columns or rows.
// It works by index alongside `createGridFocus`, which keeps the active cell,
// so a range reaches rows that aren't rendered, and it reads and writes a
// range as tab-separated text, the format spreadsheets copy and paste.
import { entry } from '../../kernel/store';
import type { PrimitiveContext, StateKey, Store } from '../../kernel/types';
import { createAutoScroll } from '../drag-and-drop/autoScroll';
import { createDragSession } from '../drag-and-drop/drag';
import { type GridCell, type GridFocus, isRTL } from '../focus-and-keys/gridFocus';
import { announce } from '../platform/announce';

/**
 * A range from the cell it started at to the cell it reaches.
 * @experimental
 */
type CellRange = { anchor: GridCell; end: GridCell };

/**
 * A range's rows and columns, from 0 and inclusive.
 * @experimental
 */
type CellBounds = { top: number; left: number; bottom: number; right: number };

/**
 * Why the range changed: a key, a press on a cell, a drag across cells, or a call from code.
 * @experimental
 */
type CellRangeReason = 'list-navigation' | 'item-press' | 'drag' | 'imperative';

/**
 * How `createCellRange` reads the grid.
 * @experimental
 */
type CellRangeOptions<
  State extends object,
  Key extends string = StateKey<State, CellRange | null | undefined>,
> = {
  /** The state key that holds the `CellRange`, or `null` when only the active cell is selected. */
  key: Key;
  /** The grid's focus, which keeps the active cell. */
  grid: GridFocus;
  /** How many rows the range can reach. */
  rows: () => number;
  /** How many columns. */
  cols: () => number;
  /** Shows a cell the range grows to that may not be rendered, like `createGridFocus`'s `reveal`. */
  reveal?: (cell: GridCell) => void;
  /**
   * Asks for a new range and returns whether it went through. Defaults to
   * writing the state; pass the primitive's change to report it.
   */
  set?: (range: CellRange | null, details: { reason: CellRangeReason; event?: Event }) => boolean;
  /** What screen readers hear after the range changes from the keyboard. Defaults to English. */
  message?: (bounds: CellBounds) => string;
};

/**
 * The English message `createCellRange` announces unless you pass `message`.
 * @experimental
 */
function cellRangeMessage({ top, left, bottom, right }: CellBounds) {
  const rows = bottom - top + 1;
  const cols = right - left + 1;
  return rows * cols === 1
    ? '1 cell selected'
    : `${rows} ${rows === 1 ? 'row' : 'rows'} by ${cols} ${cols === 1 ? 'column' : 'columns'} selected`;
}

const boundsOf = ({ anchor, end }: CellRange) => ({
  top: Math.min(anchor.row, end.row),
  left: Math.min(anchor.col, end.col),
  bottom: Math.max(anchor.row, end.row),
  right: Math.max(anchor.col, end.col),
});

/**
 * Text with tabs between cells and newlines between rows, quoted where a cell holds either.
 * @experimental
 */
function cellsToText(rows: string[][]): string {
  const quote = (value: string) =>
    /[\t\n\r"]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  const text = rows.map(row => row.map(quote).join('\t')).join('\n');
  // Ours: a last row of one empty cell needs the ending newline, or it reads back as that newline.
  return text.endsWith('\n') ? `${text}\n` : text;
}

/**
 * Reads tab-separated text, as spreadsheets copy it, into rows of cells.
 * @experimental
 */
function textToCells(text: string): string[][] {
  let row: string[] = [];
  const rows = [row];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"' && cell === '') {
      quoted = true;
    } else if (char === '\t') {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') {
        i++;
      }
      row.push(cell);
      cell = '';
      row = [];
      rows.push(row);
    } else {
      cell += char;
    }
  }
  row.push(cell);
  // A copied range ends with a newline, which isn't another row.
  if (rows.length > 1 && row.length === 1 && row[0] === '') {
    rows.pop();
  }
  return rows;
}

/**
 * Lets users select a rectangle of cells. Call it once in `api` after
 * `createGridFocus`, keep it on the api, and wire the cell slot through it
 * instead of the grid:
 *
 * ```ts
 * cell: {
 *   props: slotProps<{ value: string; row: number; col: number }>({ value: true, row: 'number', col: 'number' }),
 *   role: 'gridcell',
 *   focus: 'roving',
 *   attrs: (state, { props, api }) => ({
 *     tabIndex: api.grid.tabIndex(state, props),
 *     ...api.range.cellAttrs(state, props),
 *   }),
 *   on: {
 *     keydown: (event, { api }) => api.range.keydown(event),
 *     pointerdown: (event, { api, props }) => api.range.pointerdown(event, props),
 *   },
 *   bind: (el, { api, props }) => api.range.bind(el, props),
 * },
 * ```
 *
 * Render each cell with its own `value`, like `"1:2"`, so the primitive can tell
 * the cells apart.
 * @experimental
 */
function createCellRange<
  State extends Record<Key, CellRange | null | undefined>,
  Key extends string = StateKey<State, CellRange | null | undefined>,
>(
  context: Pick<PrimitiveContext<unknown, State>, 'store' | 'onConnect'>,
  options: CellRangeOptions<State, Key>,
) {
  const { store } = context;
  const { grid } = options;
  const joined = new WeakSet<Element>();
  // UI SDK passes `onDestroy`; ours ends a running drag on each disconnect.
  const drags = createDragSession(cancel => context.onConnect(() => cancel));

  // The range's own field of the state, which `Key` holds as a `CellRange`.
  const ranges: Store<Record<Key, CellRange | null | undefined>> = store;
  const current = () => store.get()[options.key];
  const set = (range: CellRange | null, details: { reason: CellRangeReason; event?: Event }) => {
    if (options.set) return options.set(range, details);
    ranges.set(entry(options.key, range));
    return true;
  };
  const clamp = (cell: GridCell) => ({
    row: Math.max(0, Math.min(options.rows() - 1, cell.row)),
    col: Math.max(0, Math.min(options.cols() - 1, cell.col)),
  });
  const everyCell = () => ({
    anchor: { row: 0, col: 0 },
    end: { row: options.rows() - 1, col: options.cols() - 1 },
  });
  const say = (range: CellRange | null) => {
    const bounds = boundsAround(range);
    if (bounds) {
      announce((options.message ?? cellRangeMessage)(bounds));
    }
  };

  const boundsAround = (range: CellRange | null | undefined) => {
    if (range) {
      return boundsOf(range);
    }
    const active = grid.active();
    return active
      ? {
          top: active.row,
          left: active.col,
          bottom: active.row,
          right: active.col,
        }
      : null;
  };

  const api = {
    /** The selected rows and columns: the range, or the active cell alone, or `null` before the grid is entered. */
    bounds(state: State) {
      return boundsAround(state[options.key]);
    },
    /** Whether a cell is in the range. */
    contains(state: State, cell: GridCell) {
      const bounds = api.bounds(state);
      return (
        !!bounds &&
        cell.row >= bounds.top &&
        cell.row <= bounds.bottom &&
        cell.col >= bounds.left &&
        cell.col <= bounds.right
      );
    },
    /**
     * A cell's `aria-selected`, `data-selected`, and `data-range-edge`, the
     * range's sides it sits on, like `"top left"`, for drawing its outline
     * with `[data-range-edge~="top"]`.
     */
    cellAttrs(state: State, cell: GridCell) {
      const range = state[options.key];
      const selected = !!range && api.contains(state, cell);
      if (!selected) {
        return { 'aria-selected': 'false' };
      }
      const { top, left, bottom, right } = boundsOf(range);
      const edges = [
        cell.row === top && 'top',
        cell.col === right && 'right',
        cell.row === bottom && 'bottom',
        cell.col === left && 'left',
      ].filter(Boolean);
      return {
        'aria-selected': 'true',
        'data-selected': '',
        'data-range-edge': edges.length ? edges.join(' ') : undefined,
      };
    },
    /** Selects a range, or `null` for the active cell alone. */
    select(
      range: CellRange | null,
      details: { reason: CellRangeReason; event?: Event | undefined } = {
        reason: 'imperative',
      },
    ) {
      const next = range && {
        anchor: clamp(range.anchor),
        end: clamp(range.end),
      };
      const previous = current();
      if (
        previous === next ||
        (previous &&
          next &&
          previous.anchor.row === next.anchor.row &&
          previous.anchor.col === next.anchor.col &&
          previous.end.row === next.end.row &&
          previous.end.col === next.end.col)
      ) {
        return false;
      }
      return set(next, details);
    },
    /** Selects every cell, keeping the active one. */
    selectAll(details?: { reason: CellRangeReason; event?: Event | undefined }) {
      return api.select(everyCell(), details);
    },
    /** Selects whole rows, from one to another. */
    selectRows(
      from: number,
      to = from,
      details?: { reason: CellRangeReason; event?: Event | undefined },
    ) {
      return api.select(
        {
          anchor: { row: from, col: 0 },
          end: { row: to, col: options.cols() - 1 },
        },
        details,
      );
    },
    /** Selects whole columns, from one to another. */
    selectColumns(
      from: number,
      to = from,
      details?: { reason: CellRangeReason; event?: Event | undefined },
    ) {
      return api.select(
        {
          anchor: { row: 0, col: from },
          end: { row: options.rows() - 1, col: to },
        },
        details,
      );
    },
    /** Joins a rendered cell, for focus and for finding it under a dragging pointer. Return its cleanup from `bind`. */
    bind(el: HTMLElement, cell: GridCell) {
      joined.add(el);
      const leave = grid.bind(el, cell);
      return () => {
        joined.delete(el);
        leave();
      };
    },
    /**
     * Handles a key pressed in the grid and returns whether it did anything.
     * Shift with an arrow grows the range a cell, with Control to the grid's
     * edge, and Shift with Home or End to the row's ends; Shift+Space takes
     * the rows, Control+Space the columns, Control+A every cell, and Escape
     * goes back to the active cell. Anything else moves the active cell
     * through the grid, which drops the range.
     */
    keydown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey) {
        return false;
      }
      const active = grid.active() ?? { row: 0, col: 0 };
      const range = current();
      const mod = event.ctrlKey || event.metaKey;
      const done = (next: CellRange | null) => {
        event.preventDefault();
        if (api.select(next, { reason: 'list-navigation', event })) {
          say(next);
        }
        return true;
      };
      if (mod && !event.shiftKey && event.key.toLowerCase() === 'a') {
        return done(everyCell());
      }
      if (event.key === ' ' && event.shiftKey && !mod) {
        const { top, bottom } = range ? boundsOf(range) : { top: active.row, bottom: active.row };
        return done({
          anchor: { row: top, col: 0 },
          end: { row: bottom, col: options.cols() - 1 },
        });
      }
      if (event.key === ' ' && mod && !event.shiftKey) {
        const { left, right } = range ? boundsOf(range) : { left: active.col, right: active.col };
        return done({
          anchor: { row: 0, col: left },
          end: { row: options.rows() - 1, col: right },
        });
      }
      if (event.key === 'Escape' && range) {
        return done(null);
      }
      if (event.shiftKey) {
        const rtl = event.target instanceof Element && isRTL(event.target);
        const end = range?.end ?? active;
        const last = { row: options.rows() - 1, col: options.cols() - 1 };
        const far = (to: number, edge: number) => (mod ? edge : to);
        let to: GridCell | undefined;
        if (event.key === 'ArrowUp') {
          to = { row: far(end.row - 1, 0), col: end.col };
        } else if (event.key === 'ArrowDown') {
          to = { row: far(end.row + 1, last.row), col: end.col };
        } else if (event.key === 'ArrowLeft') {
          to = {
            row: end.row,
            col: far(end.col + (rtl ? 1 : -1), rtl ? last.col : 0),
          };
        } else if (event.key === 'ArrowRight') {
          to = {
            row: end.row,
            col: far(end.col + (rtl ? -1 : 1), rtl ? 0 : last.col),
          };
        } else if (event.key === 'Home') {
          to = mod ? { row: 0, col: 0 } : { row: end.row, col: 0 };
        } else if (event.key === 'End') {
          to = mod ? last : { row: end.row, col: last.col };
        }
        if (to) {
          const next = { anchor: range?.anchor ?? active, end: clamp(to) };
          options.reveal?.(next.end);
          return done(
            next.anchor.row === next.end.row && next.anchor.col === next.end.col ? null : next,
          );
        }
      }
      if (!grid.keydown(event)) {
        return false;
      }
      api.select(null, { reason: 'list-navigation', event });
      return true;
    },
    /**
     * Starts a range on a press: the cell becomes active, and dragging paints
     * the range to the cell under the pointer, scrolling near the grid's
     * edges. Shift stretches the range from the active cell instead.
     */
    pointerdown(event: PointerEvent, cell: GridCell) {
      if (!drags.accepts(event)) {
        return;
      }
      const active = grid.active();
      if (event.shiftKey && active) {
        event.preventDefault();
        api.select(
          { anchor: current()?.anchor ?? active, end: cell },
          { reason: 'item-press', event },
        );
        return;
      }
      grid.focus(cell, { reason: 'item-press', event });
      api.select(null, { reason: 'item-press', event });
      // An adapter may pass a native event whose currentTarget is a delegating
      // root, like React's, which is the document in a Next app.
      const pressed = event.currentTarget;
      let el =
        pressed instanceof Element && joined.has(pressed)
          ? pressed
          : event.target instanceof Element
            ? event.target
            : null;
      while (el && !joined.has(el)) {
        el = el.parentElement;
      }
      if (!(el instanceof HTMLElement)) {
        return;
      }
      let last = { x: event.clientX, y: event.clientY };
      const paint = () => {
        const hit = el.ownerDocument
          .elementsFromPoint(last.x, last.y)
          .map(node => (joined.has(node) ? grid.placeOf(node) : undefined))
          .find(Boolean);
        if (!hit) {
          return;
        }
        api.select(
          hit.row === cell.row && hit.col === cell.col ? null : { anchor: cell, end: hit },
          {
            reason: 'drag',
            event,
          },
        );
      };
      const scroll = createAutoScroll({ onScroll: paint });
      drags.start(el, event, {
        onMove: ({ x, y }) => {
          last = { x, y };
          scroll.update(x, y);
          paint();
        },
        onEnd: () => scroll.stop(),
      });
    },
    /** The range's text, read cell by cell, with tabs between cells and newlines between rows. */
    text(state: State, read: (cell: GridCell) => string) {
      const bounds = api.bounds(state);
      if (!bounds) {
        return '';
      }
      const rows: string[][] = [];
      for (let row = bounds.top; row <= bounds.bottom; row++) {
        const cells: string[] = [];
        for (let col = bounds.left; col <= bounds.right; col++) {
          cells.push(read({ row, col }));
        }
        rows.push(cells);
      }
      return cellsToText(rows);
    },
  };
  return api;
}

/**
 * What `createCellRange` returns.
 * @experimental
 */
type CellRangeSelection = ReturnType<typeof createCellRange>;

export {
  type CellBounds,
  type CellRange,
  type CellRangeOptions,
  type CellRangeReason,
  type CellRangeSelection,
  cellRangeMessage,
  cellsToText,
  createCellRange,
  textToCells,
};
