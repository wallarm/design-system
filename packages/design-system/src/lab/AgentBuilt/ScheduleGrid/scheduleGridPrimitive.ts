import {
  announce,
  type CellRange,
  type ChangeDetails,
  createCellRange,
  createChange,
  createDragSession,
  createGridFocus,
  definePrimitive,
  type GridCell,
  slotProps,
} from '@wallarm-org/behaviors';

// 'keyboard' is Space or Enter on a cell, a range or a header; 'drag' a painted range.
export type ScheduleGridReason = 'item-press' | 'keyboard' | 'drag' | 'imperative';

export interface ScheduleGridOptions {
  /** The ids (each cell's `value`) of the slots that are on. */
  value?: string[] | undefined;
  defaultValue?: string[] | undefined;
  disabled?: boolean | undefined;
  onValueChange?:
    | ((value: string[], details: ChangeDetails<ScheduleGridReason>) => void)
    | undefined;
}

export interface ScheduleGridState {
  value: string[];
  /** The grid position holding the tab stop: row 0 is the header row, column 0 the row headers. */
  active: GridCell | null;
  /** The range being painted, in grid positions: a drag, or Shift with the arrows. */
  range: CellRange | null;
  /** What the range paints: on when it started on an off slot. */
  paintOn: boolean;
  disabled: boolean;
}

export interface Place {
  /** The slot id, for a cell; the header's own key, for a header. */
  value: string;
  /** Grid position. */
  pos: GridCell;
  el: HTMLElement;
}

// Cells and headers take day and hour indexes; the grid adds the header row and column.
const cellPos = (props: { day: number; hour: number }): GridCell => ({
  row: props.day + 1,
  col: props.hour + 1,
});
const columnHeaderPos = (props: { hour?: number | undefined }): GridCell => ({
  row: 0,
  col: props.hour === undefined ? 0 : props.hour + 1,
});
const rowHeaderPos = (props: { day: number }): GridCell => ({ row: props.day + 1, col: 0 });

const inBounds = (
  { row, col }: GridCell,
  b: { top: number; left: number; bottom: number; right: number },
) => row >= b.top && row <= b.bottom && col >= b.left && col <= b.right;

const isActivation = (event: KeyboardEvent) =>
  (event.key === ' ' || event.key === 'Enter') &&
  !event.shiftKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey;

/**
 * A week of hours people paint on or off: an APG data grid with one tab stop. Space paints the
 * focused slot or range, a header paints its day or hour, a drag paints the rectangle it covers.
 */
export const scheduleGrid = definePrimitive({
  name: 'schedule-grid',
  state: (options: ScheduleGridOptions): ScheduleGridState => ({
    value: options.value ?? options.defaultValue ?? [],
    active: null,
    range: null,
    paintOn: true,
    disabled: false,
  }),
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'list', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const places = () =>
      [...ctx.parts()].flatMap((part): (Place & { slot: string })[] => {
        const { day, hour } = part.props;
        const pos =
          part.slot === 'cell'
            ? cellPos({ day: Number(day), hour: Number(hour) })
            : part.slot === 'columnHeader'
              ? columnHeaderPos({ hour: typeof hour === 'number' ? hour : undefined })
              : part.slot === 'rowHeader'
                ? rowHeaderPos({ day: Number(day) })
                : null;
        return pos ? [{ slot: part.slot, value: part.key, pos, el: part.el }] : [];
      });
    const cells = () => places().filter(p => p.slot === 'cell');
    const at = (cell: GridCell) =>
      places().find(p => p.pos.row === cell.row && p.pos.col === cell.col);
    const size = {
      rows: () => Math.max(0, ...places().map(p => p.pos.row + 1)),
      cols: () => Math.max(0, ...places().map(p => p.pos.col + 1)),
    };
    const grid = createGridFocus<ScheduleGridState>(ctx, {
      key: 'active',
      ...size,
      disabled: cell => !at(cell),
    });
    const startPaint = (anchor: GridCell) => {
      const place = at(anchor);
      const on = place?.slot === 'cell' && ctx.store.get().value.includes(place.value);
      ctx.store.set({ paintOn: !on });
    };
    const range = createCellRange<ScheduleGridState>(ctx, {
      key: 'range',
      grid,
      ...size,
      set: next => {
        if (next && !ctx.store.get().range) startPaint(next.anchor);
        ctx.store.set({ range: next });
        return true;
      },
    });

    const setValue = (value: string[], reason: ScheduleGridReason, event?: Event) =>
      !ctx.store.get().disabled && change('value', value, { reason, event });

    const write = (ids: string[], on: boolean, reason: ScheduleGridReason, event?: Event) => {
      const { value } = ctx.store.get();
      const next = on
        ? [...value, ...ids.filter(id => !value.includes(id))]
        : value.filter(id => !ids.includes(id));
      const changed = setValue(next, reason, event);
      if (changed && ids.length > 1) announce(`${ids.length} slots turned ${on ? 'on' : 'off'}`);
      return changed;
    };

    /** Paints the range, or the active slot alone, and drops the range. */
    const paint = (reason: ScheduleGridReason, event?: Event) => {
      const state = ctx.store.get();
      const bounds = range.bounds(state);
      if (!bounds) return false;
      if (!state.range) startPaint({ row: bounds.top, col: bounds.left });
      const on = ctx.store.get().paintOn;
      ctx.store.set({ range: null });
      return write(
        cells()
          .filter(c => inBounds(c.pos, bounds))
          .map(c => c.value),
        on,
        reason,
        event,
      );
    };

    /** Paints a header's day or hour (or every slot, for the corner): on unless all are on. */
    const paintHeader = (pos: GridCell, reason: ScheduleGridReason, event?: Event) => {
      const ids = cells()
        .filter(
          c => (pos.row === 0 || c.pos.row === pos.row) && (pos.col === 0 || c.pos.col === pos.col),
        )
        .map(c => c.value);
      const { value } = ctx.store.get();
      ctx.store.set({ range: null });
      return write(ids, !ids.every(id => value.includes(id)), reason, event);
    };

    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    const pointerdown = (event: PointerEvent, el: HTMLElement, anchor: GridCell) => {
      if (!drags.accepts(event) || ctx.store.get().disabled) return;
      grid.focus(anchor, { reason: 'item-press', event });
      range.select({ anchor, end: anchor }, { reason: 'item-press', event });
      let moved = false;
      drags.start(el, event, {
        cancelOnEscape: true,
        onMove: ({ x, y }) => {
          const hit = el.ownerDocument.elementFromPoint(x, y)?.closest('[role="gridcell"]');
          const end = hit ? grid.placeOf(hit) : undefined;
          const current = ctx.store.get().range?.end;
          if (!end || (current && current.row === end.row && current.col === end.col)) return;
          moved = true;
          range.select({ anchor, end }, { reason: 'drag', event });
        },
        onEnd: (up, canceled) => {
          if (canceled) ctx.store.set({ range: null });
          else paint(moved ? 'drag' : 'item-press', up);
        },
      });
    };

    const headerKeydown = (event: KeyboardEvent, pos: GridCell) => {
      if (!isActivation(event)) return range.keydown(event);
      event.preventDefault();
      return paintHeader(pos, 'keyboard', event);
    };

    return { grid, range, cells, paint, paintHeader, headerKeydown, pointerdown, setValue };
  },
  agent: {
    actions: {
      setValue: (api, value: string[]) => api.setValue(value, 'imperative'),
    },
    items: api =>
      api.cells().map(c => ({
        value: c.value,
        label: c.el.getAttribute('aria-label') ?? c.el.textContent ?? c.value,
      })),
  },
  slots: {
    root: {
      role: 'grid',
      attrs: state => ({
        'aria-multiselectable': true,
        'aria-disabled': state.disabled || undefined,
        'data-disabled': state.disabled ? '' : undefined,
        'data-painting': state.range ? '' : undefined,
      }),
    },
    row: { role: 'row', props: slotProps<{ value: string }>({ value: true }) },
    columnHeader: {
      role: 'columnheader',
      focus: 'roving',
      props: slotProps<{ value: string; hour?: number | undefined }>({
        value: true,
        hour: 'number',
      }),
      attrs: (state, { api, props }) => ({
        tabIndex: api.grid.tabIndex(state, columnHeaderPos(props)),
      }),
      press: (ctx, event) => ctx.api.paintHeader(columnHeaderPos(ctx.props), 'item-press', event),
      on: { keydown: (event, { api, props }) => api.headerKeydown(event, columnHeaderPos(props)) },
      bind: (el, { api, props }) => api.range.bind(el, columnHeaderPos(props)),
    },
    rowHeader: {
      role: 'rowheader',
      focus: 'roving',
      props: slotProps<{ value: string; day: number }>({ value: true, day: 'number' }),
      attrs: (state, { api, props }) => ({
        tabIndex: api.grid.tabIndex(state, rowHeaderPos(props)),
      }),
      press: (ctx, event) => ctx.api.paintHeader(rowHeaderPos(ctx.props), 'item-press', event),
      on: { keydown: (event, { api, props }) => api.headerKeydown(event, rowHeaderPos(props)) },
      bind: (el, { api, props }) => api.range.bind(el, rowHeaderPos(props)),
    },
    cell: {
      role: 'gridcell',
      focus: 'roving',
      props: slotProps<{ value: string; day: number; hour: number }>({
        value: true,
        day: 'number',
        hour: 'number',
      }),
      attrs: (state, { api, props }) => {
        const pos = cellPos(props);
        const on = state.value.includes(props.value);
        const previewed =
          state.range !== null && api.range.contains(state, pos) && on !== state.paintOn;
        return {
          tabIndex: api.grid.tabIndex(state, pos),
          'aria-selected': on,
          'aria-disabled': state.disabled || undefined,
          'data-state': on ? 'on' : 'off',
          'data-preview': previewed ? (state.paintOn ? 'on' : 'off') : undefined,
        };
      },
      on: {
        keydown: (event, { api }) => {
          if (!isActivation(event)) return api.range.keydown(event);
          event.preventDefault();
          return api.paint('keyboard', event);
        },
        pointerdown: (event, { api, el, props }) => api.pointerdown(event, el, cellPos(props)),
      },
      bind: (el, { api, props }) => api.range.bind(el, cellPos(props)),
    },
  },
});
