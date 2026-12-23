// A chart as an interactive table: one active point (an address into the model), moved by keys,
// the pointer or an agent, and everything derived from it: the readout a screen reader hears (an
// `aria-activedescendant` cell), the cursor and tooltip anchors, the legend's hidden rows. The
// consumer draws every pixel; the primitive reads geometry only through the `ChartLayout` it's given.

import { paintStyle } from '../../behaviors/motion/paintStyle';
import { announce } from '../../behaviors/platform/announce';
import type { VirtualReference } from '../../behaviors/popups-and-layers/position';
import { autoPosition, type PositionOptions } from '../../behaviors/popups-and-layers/position';
import type { ChartAddress, ChartModel } from '../../collections/chartModel';
import { chartMove, firstAddress } from '../../collections/chartNav';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { isRTL } from '../../kernel/env';
import { isFocusFromKeyboard } from '../../kernel/modality';
import { changeSource, createDetails } from '../../kernel/source';
import type { ChangeDetails, Store } from '../../kernel/types';
import { type ChartPointsQuery, chartActions, readChart } from './chartAgent';
import type { ChartLayout } from './chartLayout';
import {
  type ChartPointInfo,
  chartKeyHelp,
  chartSummary,
  columnInfo,
  columnText,
  pointInfo,
  pointText,
} from './chartReadout';

/**
 * Why the active point or the hidden rows changed: keys (`list-navigation`), the pointer
 * (`item-hover`), a legend item or Enter (`item-press`), focus (`focus-in`, `focus-out`), the
 * point leaving with new data or a hidden row (`item-removed`), or an api or agent call (`imperative`).
 * @experimental
 */
export type ChartReason =
  | 'list-navigation'
  | 'item-hover'
  | 'item-press'
  | 'focus-in'
  | 'focus-out'
  | 'item-removed'
  | 'imperative';

/** @experimental */
export interface ChartOptions {
  /** The table to draw and read: from `rowsToSeries`, `pivotSeries`, `bucketByTime` or `rowsToMatrix`. */
  model: ChartModel;
  /** The chart's name; or name the plot with `aria-labelledby`. */
  label?: string;
  /** `list` walks one series, `grid` rows by columns. Default: `list` for one row, else `grid`. */
  nav?: 'list' | 'grid';
  /** How Up and Down order the rows: `order` (default), `reverse` (climbs a stack) or `value`. */
  crossBy?: 'order' | 'reverse' | 'value';
  /** `vertical` for horizontal bars: the arrow pairs swap. Default `horizontal`. */
  flow?: 'horizontal' | 'vertical';
  /** `column` reads the whole column (a shared tooltip) while moving along a row. Default `point`. */
  readout?: 'point' | 'column';
  /** Where the tooltip sits; `autoPosition`'s defaults (bottom) when not given. */
  positioning?: PositionOptions;
  /** The geometry, when not built by `ChartPlot`'s `layout`: another renderer's, or a test's. */
  layout?: ChartLayout | null;
  /** The active point; pass it with `onActiveChange` to control it. */
  active?: ChartAddress | null;
  /** The active point at first, uncontrolled. */
  defaultActive?: ChartAddress | null;
  /** Called before the active point changes; `details.cancel()` keeps it. */
  onActiveChange?: (active: ChartAddress | null, details: ChangeDetails<ChartReason>) => void;
  /** Hidden row keys; pass it with `onHiddenChange` to control them. */
  hidden?: string[];
  /** Hidden row keys at first, uncontrolled. */
  defaultHidden?: string[];
  /** Called before a row is hidden or shown; `details.cancel()` keeps it. */
  onHiddenChange?: (hidden: string[], details: ChangeDetails<ChartReason>) => void;
  /** Called on Enter or a click on the active point. */
  onPointActivate?: (point: ChartPointInfo, details: ChangeDetails<ChartReason>) => void;
  /** Data is on its way: the empty part shows and the root is `aria-busy`. */
  loading?: boolean;
}

/** @experimental */
export interface ChartState {
  model: ChartModel;
  label: string | undefined;
  nav: 'list' | 'grid';
  crossBy: 'order' | 'reverse' | 'value';
  flow: 'horizontal' | 'vertical';
  readout: 'point' | 'column';
  loading: boolean;
  active: ChartAddress | null;
  /** What moved the active point last. */
  activeSource: 'keyboard' | 'pointer' | 'agent' | null;
  /** The last point keys reached: the pointer leaving goes back to it while focused. */
  lastKeyboard: ChartAddress | null;
  /** Whether the last move went along a row or across rows (the `column` readout). */
  lastMove: 'along' | 'across' | null;
  /** Whether the tooltip shows: Escape hides it until the next move. */
  detail: boolean;
  hidden: string[];
  /** The row a legend item points at: the others dim. */
  emphasized: string | null;
  /** The plot's measured size; null until it's measured. */
  size: { width: number; height: number } | null;
  layout: ChartLayout | null;
  focused: boolean;
}

const same = (a: ChartAddress | null, b: ChartAddress | null) =>
  a === b || (!!a && !!b && a.row === b.row && a.column === b.column);
const flag = (on: boolean) => (on ? '' : undefined);

/** The readout's id: a new one at each address. */
const readoutId = (id: (slot: string, key?: string) => string, { row, column }: ChartAddress) =>
  id('readout', `${row}-${column}`);

/** How a point looks: active, dimmed by an emphasized row, or missing a value. O(1). */
const pointLook = (state: ChartState, props: { row: string; column: number }) => {
  const { model, active, emphasized } = state;
  const row = model.rowIndex(props.row);
  return {
    on: !!active && active.row === row && active.column === props.column,
    dimmed: !!emphasized && emphasized !== props.row,
    missing: model.value(row, props.column) === null,
  };
};

/** Whether the model holds no value at all. */
const isEmpty = (model: ChartModel) =>
  !firstAddress(
    model,
    model.rows.map((_, i) => i),
  );

/** Runs every cleanup. */
const all =
  (...cleanups: (() => void)[]) =>
  () => {
    for (const cleanup of cleanups) cleanup();
  };

/**
 * Keeps `vars()` painted on `el`, writing only the properties whose value changed (a pointer move
 * across a column changes two of five); the cleanup removes them.
 */
function paintVars(el: HTMLElement, store: Store<ChartState>, vars: () => Record<string, string>) {
  let painted: Record<string, string> = {};
  const paint = () => {
    const next = vars();
    for (const name of Object.keys(painted)) if (!(name in next)) el.style.removeProperty(name);
    for (const [name, value] of Object.entries(next)) {
      if (painted[name] !== value) el.style.setProperty(name, value);
    }
    painted = next;
  };
  paint();
  const unsubscribe = store.subscribe(paint);
  return () => {
    unsubscribe();
    for (const name of Object.keys(painted)) el.style.removeProperty(name);
  };
}

/** Calls `paint` now and on each store change; the cleanup unsubscribes. */
function follow(store: Store<ChartState>, paint: () => void) {
  paint();
  return store.subscribe(paint);
}

/**
 * Chart: one active point over a model, moved by arrow keys, the pointer or an agent, read out as
 * an `aria-activedescendant` cell, with a tooltip anchored on it and a legend that hides rows.
 * Renderer-agnostic: geometry comes from a `ChartLayout`.
 * @experimental
 */
export const chart = definePrimitive({
  name: 'chart',
  options: {
    model: 'value',
    label: 'string',
    nav: 'string',
    crossBy: 'string',
    flow: 'string',
    readout: 'string',
    positioning: 'value',
    layout: 'value',
    loading: 'boolean',
    onPointActivate: 'callback',
    active: 'value',
    hidden: 'list',
  },
  controlled: ['active', 'hidden'],
  state: (options: ChartOptions): ChartState => ({
    model: options.model,
    label: options.label,
    nav: options.nav ?? (options.model.rows.length === 1 ? 'list' : 'grid'),
    crossBy: options.crossBy ?? 'order',
    flow: options.flow ?? 'horizontal',
    readout: options.readout ?? 'point',
    loading: !!options.loading,
    active: options.active ?? options.defaultActive ?? null,
    activeSource: null,
    lastKeyboard: null,
    lastMove: null,
    detail: false,
    hidden: options.hidden ?? options.defaultHidden ?? [],
    emphasized: null,
    size: null,
    layout: options.layout ?? null,
    focused: false,
  }),
  sync: options => ({
    model: options.model,
    label: options.label,
    nav: options.nav ?? (options.model.rows.length === 1 ? 'list' : 'grid'),
    crossBy: options.crossBy ?? 'order',
    flow: options.flow ?? 'horizontal',
    readout: options.readout ?? 'point',
    loading: !!options.loading,
    ...(options.layout !== undefined && { layout: options.layout }),
  }),
  api: context => {
    const { store, options } = context;
    const change = createChange(context);
    let plot: HTMLElement | null = null;
    // The plot's page rect, read once a hover and dropped on leave or resize: a move reads none.
    let rect: DOMRect | null = null;
    // The last pointer position: a redraw's synthetic move at the same spot changes nothing.
    let pointer = { x: Number.NaN, y: Number.NaN };
    // `visibleRows`, kept while the model and the hidden keys stay the same.
    let rowsFor: { model: ChartModel; hidden: string[]; rows: number[] } | null = null;

    const visibleRows = (state = store.get()) => {
      if (rowsFor?.model !== state.model || rowsFor.hidden !== state.hidden) {
        const rows = state.model.rows.flatMap((row, i) =>
          state.hidden.includes(row.key) ? [] : [i],
        );
        rowsFor = { model: state.model, hidden: state.hidden, rows };
      }
      return rowsFor.rows;
    };

    type Source = ChartState['activeSource'];
    type Details = { reason: ChartReason; event?: Event | undefined };
    const setActive = (next: ChartAddress | null, source: Source, details: Details) => {
      const state = store.get();
      if (same(state.active, next)) {
        if (state.activeSource !== source && next) store.set({ activeSource: source });
        return true;
      }
      const done = change('active', next, details);
      if (done) store.set({ activeSource: next ? source : null });
      return done;
    };

    /** Whether `address` is a drawn point: a visible row with a value there. */
    const shown = (address: ChartAddress | null, state = store.get()): address is ChartAddress =>
      !!address &&
      visibleRows(state).includes(address.row) &&
      state.model.value(address.row, address.column) !== null;

    /** The point the keys move from: the active one, the last the keys reached, or the first. */
    const origin = (state = store.get()) =>
      [state.active, state.lastKeyboard].find(a => shown(a, state)) ??
      firstAddress(state.model, visibleRows(state));

    // A new model: the active point follows its key, else the nearest point left in its row.
    let modelSeen = store.get().model;
    context.onConnect(() =>
      store.subscribe(() => {
        const state = store.get();
        if (state.model === modelSeen) return;
        const before = modelSeen;
        modelSeen = state.model;
        rect = null;
        const { active } = state;
        if (!active) return;
        const moved = state.model.addressOf(before.pointKey(active));
        const next =
          moved && state.model.value(moved.row, moved.column) !== null
            ? moved
            : firstAddress(state.model, visibleRows(state));
        if (!same(next, active)) setActive(next, state.activeSource, { reason: 'item-removed' });
        if (state.lastKeyboard) store.set({ lastKeyboard: next });
      }),
    );

    const api = {
      /** The state of the store (not this render's options). */
      state: () => store.get(),
      visibleRows: () => visibleRows(),
      /** A point's info, for a tooltip row or a custom readout. */
      info: (address: ChartAddress) => pointInfo(store.get().model, address),
      /** The visible points of a column: a shared tooltip's rows. */
      columnInfo: (column: number) => columnInfo(store.get().model, column, visibleRows()),
      /** What the active point reads as: the screen reader's name for it. */
      readout(state = store.get()) {
        const { active, model } = state;
        if (!active) return '';
        if (state.readout === 'column' && state.lastMove !== 'across') {
          return columnText(model, active.column, visibleRows(state));
        }
        return pointText(model, pointInfo(model, active));
      },
      summary: (state = store.get()) => chartSummary(state.model, visibleRows(state)),
      keyHelp: (state = store.get()) => chartKeyHelp(state.nav),
      empty: (state = store.get()) => state.loading || isEmpty(state.model),
      /** Moves the active point and shows its tooltip, without focus: an agent's or a script's. */
      activate(address: ChartAddress | null, details: Details = { reason: 'imperative' }) {
        const done = setActive(address, 'agent', details);
        if (done) store.set({ detail: !!address });
        return done;
      },
      /** The pointer is over `address` (null: over no point). */
      hover(address: ChartAddress | null, event: PointerEvent) {
        if (event.clientX === pointer.x && event.clientY === pointer.y) return;
        pointer = { x: event.clientX, y: event.clientY };
        if (!address) return api.leave(event);
        if (setActive(address, 'pointer', { reason: 'item-hover', event })) {
          store.set({ detail: true });
        }
      },
      /** The pointer left: back to the keys' point while focused, else nothing is active. */
      leave(event: PointerEvent) {
        rect = null;
        pointer = { x: Number.NaN, y: Number.NaN };
        const { focused, lastKeyboard, activeSource } = store.get();
        if (activeSource !== 'pointer') return;
        if (focused && lastKeyboard)
          setActive(lastKeyboard, 'keyboard', { reason: 'item-hover', event });
        else setActive(null, null, { reason: 'item-hover', event });
      },
      keydown(event: KeyboardEvent) {
        const state = store.get();
        if (event.key === 'Escape') {
          if (!state.detail || !state.active) return;
          event.preventDefault();
          event.stopPropagation();
          store.set({ detail: false });
          return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
          if (!state.active) return;
          event.preventDefault();
          api.press(event);
          return;
        }
        const from = origin(state);
        if (!from) return;
        const next = chartMove(state.model, visibleRows(state), from, event.key, {
          nav: state.nav,
          crossBy: state.crossBy,
          flow: state.flow,
          rtl: isRTL(plot),
          ctrl: event.ctrlKey || event.metaKey,
        });
        if (!next) return;
        event.preventDefault();
        const lastMove = next.row === from.row ? 'along' : 'across';
        if (setActive(next, 'keyboard', { reason: 'list-navigation', event })) {
          store.set({ lastKeyboard: next, detail: true, lastMove });
        }
      },
      focus(event: FocusEvent) {
        store.set({ focused: true });
        const state = store.get();
        if (state.active || !isFocusFromKeyboard()) return;
        const first = origin(state);
        if (first && setActive(first, 'keyboard', { reason: 'focus-in', event })) {
          store.set({ lastKeyboard: first, detail: true, lastMove: null });
        }
      },
      blur(event: FocusEvent) {
        store.set({ focused: false, detail: false });
        if (store.get().activeSource === 'keyboard')
          setActive(null, null, { reason: 'focus-out', event });
      },
      /** Enter, Space or a click: the active point is activated. */
      press(event: MouseEvent | KeyboardEvent) {
        const { active } = store.get();
        if (!active) return;
        const reason = 'item-press' as const;
        options().onPointActivate?.(
          api.info(active),
          createDetails({ reason, event }, changeSource(reason, event)),
        );
      },
      /** Hides or shows a row by key (`on` omitted toggles), and says so to screen readers. */
      toggleRow(key: string, on?: boolean, details: Details = { reason: 'imperative' }) {
        const state = store.get();
        const index = state.model.rowIndex(key);
        if (index < 0) return false;
        const shown = !state.hidden.includes(key);
        const show = on ?? !shown;
        if (show === shown) return true;
        const hidden = show ? state.hidden.filter(k => k !== key) : [...state.hidden, key];
        if (!change('hidden', hidden, details)) return false;
        const label = state.model.rows[index]?.label ?? key;
        announce(`${label} ${show ? 'shown' : 'hidden'}`);
        if (show) return true;
        // The active point and the keys' last point leave the hidden row for the same column.
        const rows = visibleRows();
        const moved = (at: ChartAddress) =>
          rows
            .map(row => ({ row, column: at.column }))
            .find(a => state.model.value(a.row, a.column) !== null) ??
          firstAddress(state.model, rows);
        const { active, lastKeyboard } = store.get();
        if (lastKeyboard?.row === index) store.set({ lastKeyboard: moved(lastKeyboard) });
        if (active?.row === index) {
          setActive(moved(active), store.get().activeSource, { reason: 'item-removed' });
        }
        return true;
      },
      /** Points a legend item at a row (null: none): the others dim. */
      emphasize(key: string | null) {
        store.set({ emphasized: key });
      },
      setLayout(layout: ChartLayout | null) {
        store.set({ layout });
      },
      setSize(size: { width: number; height: number }) {
        const current = store.get().size;
        if (current && current.width === size.width && current.height === size.height) return;
        rect = null;
        store.set({ size });
      },
      /** Where the active point is on the page, for a tooltip: null when it isn't drawn. */
      anchor(): VirtualReference | null {
        const { active, layout } = store.get();
        const at = active && layout?.locate(active);
        if (!at || !plot) return null;
        const el = plot;
        return {
          contextElement: el,
          getBoundingClientRect() {
            const box = el.getBoundingClientRect();
            const x = box.left + at.x;
            const y = box.top + at.y;
            const width = at.width ?? 0;
            const height = at.height ?? 0;
            return { x, y, left: x, top: y, width, height, right: x + width, bottom: y + height };
          },
        };
      },
      /** The plot: measures itself, paints the active point's place and takes the pointer. */
      bindPlot(el: HTMLElement) {
        plot = el;
        const observer =
          typeof ResizeObserver === 'undefined'
            ? null
            : new ResizeObserver(([entry]) => {
                if (entry)
                  api.setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
              });
        observer?.observe(el);
        return all(
          () => {
            observer?.disconnect();
            plot = null;
          },
          paintVars(el, store, (): Record<string, string> => {
            const { active, layout } = store.get();
            const at = active && layout?.locate(active);
            if (!at) return {};
            const width = at.width ?? 0;
            return {
              '--chart-x': `${at.x + width / 2}px`,
              '--chart-y': `${at.y}px`,
              '--chart-left': `${at.x}px`,
              '--chart-width': `${width}px`,
              '--chart-height': `${at.height ?? 0}px`,
            };
          }),
        );
      },
      pointermove(event: PointerEvent, el: HTMLElement) {
        const { layout } = store.get();
        if (!layout) return;
        rect ??= el.getBoundingClientRect();
        api.hover(layout.pick(event.clientX - rect.left, event.clientY - rect.top), event);
      },
      /** The active cell: its text is the readout, painted without a render. */
      bindReadout(el: HTMLElement) {
        const stopText = follow(store, () => {
          const text = api.readout();
          if (el.textContent !== text) el.textContent = text;
        });
        return all(
          stopText,
          paintStyle(
            el,
            () =>
              'position:absolute;left:var(--chart-left,0);top:var(--chart-y,0);width:var(--chart-width,1px);height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none',
          ),
        );
      },
      /** The tooltip follows the active point, placed again each time it moves. */
      bindTooltip(el: HTMLElement) {
        let at: unknown[] = [];
        let stop: () => void = () => undefined;
        const place = () => {
          const { active, layout, size } = store.get();
          const next = [active?.row, active?.column, layout, size];
          if (next.every((value, i) => Object.is(value, at[i]))) return;
          at = next;
          stop();
          const anchor = api.anchor();
          stop = anchor ? autoPosition(anchor, el, options().positioning) : () => undefined;
        };
        const unsubscribe = follow(store, place);
        return () => {
          unsubscribe();
          stop();
        };
      },
    };
    return api;
  },
  // `chartAgent`, forwarded: untyped `api` parameters keep the api inferred from `api` above, not
  // narrowed to the `ChartAgentApi` the surface is typed on.
  agent: {
    read: (state, api) => readChart(state, api),
    actions: {
      readPoints: (api, query?: ChartPointsQuery) => chartActions.readPoints(api, query),
      showPoint: (api, series: string, x: string) => chartActions.showPoint(api, series, x),
      showSeries: (api, series: string, on: boolean) => chartActions.showSeries(api, series, on),
    },
  },
  slots: {
    root: {
      // A named figure: the legend and the plot inside it are the chart's, and an agent finds the
      // chart by this name. The plot repeats it: a listbox must be named, and focus lands there.
      attrs: state => ({
        role: state.label ? 'figure' : undefined,
        'aria-label': state.label,
        'data-empty': flag(state.loading || isEmpty(state.model)),
        'data-loading': flag(state.loading),
        'aria-busy': state.loading ? 'true' : undefined,
      }),
    },
    plot: {
      focus: state => (state.loading || isEmpty(state.model) ? { none: 'empty' } : 'tab-stop'),
      attrs: (state, { id, api }) => {
        const empty = api.empty(state);
        const grid = state.nav === 'grid';
        if (empty) {
          return {
            role: 'img',
            'aria-label': [state.label, state.loading ? 'Loading' : 'No data']
              .filter(Boolean)
              .join('. '),
            'data-empty': '',
          };
        }
        const rows = api.visibleRows();
        return {
          role: grid ? 'grid' : 'listbox',
          'aria-roledescription': 'chart',
          'aria-label': state.label,
          'aria-readonly': grid ? 'true' : undefined,
          'aria-rowcount': grid ? rows.length : undefined,
          'aria-colcount': grid ? state.model.columns.length : undefined,
          // The id follows the address: a screen reader announces a new active descendant, while a
          // new text on the same one is often left unsaid.
          'aria-activedescendant': state.active ? readoutId(id, state.active) : undefined,
          'aria-describedby': `${id('summary')} ${id('help')}`,
          tabIndex: 0,
          'data-active': flag(!!state.active),
          'data-source': state.activeSource ?? undefined,
          'data-detail': flag(state.detail && !!state.active),
        };
      },
      on: {
        pointermove: (event, { el, api }) => api.pointermove(event, el),
        pointerleave: (event, { api }) => api.leave(event),
        keydown: (event, { api }) => api.keydown(event),
        focus: (event, { api }) => api.focus(event),
        blur: (event, { api }) => api.blur(event),
        click: (event, { api }) => api.press(event),
      },
      bind: (el, { api }) => api.bindPlot(el),
    },
    'readout-row': {
      present: state => !!state.active,
      attrs: (state, { api }) => {
        if (state.nav !== 'grid' || !state.active) return { role: 'none' };
        return {
          role: 'row',
          'aria-rowindex': api.visibleRows().indexOf(state.active.row) + 1,
        };
      },
    },
    readout: {
      focus: 'active-descendant',
      present: state => !!state.active,
      attrs: (state, { id }) => {
        const { active, nav, model } = state;
        if (!active) return {};
        if (nav === 'grid') {
          return {
            id: readoutId(id, active),
            role: 'gridcell',
            'aria-colindex': active.column + 1,
          };
        }
        return {
          id: readoutId(id, active),
          role: 'option',
          'aria-selected': 'true',
          'aria-posinset': active.column + 1,
          'aria-setsize': model.columns.length,
        };
      },
      bind: (el, { api }) => api.bindReadout(el),
    },
    summary: {
      attrs: (_state, { id }) => ({ id: id('summary'), hidden: true }),
    },
    help: {
      attrs: (_state, { id }) => ({ id: id('help'), hidden: true }),
    },
    series: {
      props: slotProps<{ row: string }>({ row: true }),
      attrs: (state, { props }) => {
        const hidden = state.hidden.includes(props.row);
        const emphasized = state.emphasized === props.row;
        return {
          'data-row': props.row,
          'data-hidden': flag(hidden),
          'data-emphasized': flag(emphasized),
          'data-dimmed': flag(!!state.emphasized && !emphasized),
        };
      },
    },
    point: {
      props: slotProps<{ row: string; column: number }>({ row: true, column: true }),
      attrs: (state, { props }) => {
        const { on, dimmed, missing } = pointLook(state, props);
        return {
          'data-active': flag(on),
          'data-dimmed': flag(dimmed),
          'data-missing': flag(missing),
        };
      },
      // A move changes two points: the rest keep their attributes without computing them.
      reads: (state, { props }) => {
        const { on, dimmed, missing } = pointLook(state, props);
        return `${on}${dimmed}${missing}`;
      },
    },
    cursor: {
      present: state => !!state.active,
      attrs: state => ({ 'aria-hidden': 'true', 'data-source': state.activeSource ?? undefined }),
    },
    tooltip: {
      present: state => !!state.active && state.detail,
      attrs: state => ({ 'aria-hidden': 'true', 'data-source': state.activeSource ?? undefined }),
      bind: (el, { api }) => api.bindTooltip(el),
    },
    legend: {
      role: 'group',
    },
    'legend-item': {
      props: slotProps<{ row: string }>({ row: true }),
      attrs: (state, { props }) => {
        const hidden = state.hidden.includes(props.row);
        const emphasized = state.emphasized === props.row;
        return {
          type: 'button',
          'aria-pressed': String(!hidden),
          'data-hidden': flag(hidden),
          'data-emphasized': flag(emphasized),
          'data-dimmed': flag(!!state.emphasized && !emphasized),
        };
      },
      press: ({ api, props }, event) => {
        api.toggleRow(props.row, undefined, { reason: 'item-press', event });
      },
      on: {
        pointerenter: (_event, { api, props }) => api.emphasize(props.row),
        pointerleave: (_event, { api }) => api.emphasize(null),
        focus: (_event, { api, props }) => api.emphasize(props.row),
        blur: (_event, { api }) => api.emphasize(null),
      },
    },
    empty: {
      present: state => state.loading || isEmpty(state.model),
      attrs: state => ({ role: 'status', 'data-loading': flag(state.loading) }),
    },
  },
});

/** @experimental */
export type ChartApi = ReturnType<typeof chart.config.api>;
