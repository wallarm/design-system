import {
  autoPosition,
  type ChangeDetails,
  createChange,
  createRovingFocus,
  definePrimitive,
  type RovingFocusMoveContext,
  slotProps,
} from '@wallarm-org/behaviors';
import { addDays, weekdayOf } from './days';

export type ActivityHeatmapReason = 'item-press';

export interface ActivityHeatmapOptions {
  /** The selected day, as an ISO date ('2026-03-02'); null for none. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?:
    | ((value: string | null, details: ChangeDetails<ActivityHeatmapReason>) => void)
    | undefined;
  /** The count that fills a cell with the darkest color. Default 10. */
  maxCount?: number | undefined;
  /** The locale of the cells' names. Default 'en-US'. */
  locale?: string | undefined;
}

export interface ActivityHeatmapState {
  value: string | null;
  /** The day holding the tab stop. */
  stop: string | null;
  /** The day the tooltip shows, hovered or focused. */
  active: string | null;
  activeLabel: string;
  maxCount: number;
  locale: string;
}

/** 0 for no activity, then 1 to 4 by the share of `max`. */
export const levelOf = (count: number, max: number) =>
  count <= 0 ? 0 : Math.min(4, Math.ceil((count / Math.max(max, 1)) * 4));

const dayName = (day: string, count: number, locale: string) => {
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`),
  );
  return `${count} ${count === 1 ? 'event' : 'events'} on ${date}`;
};

// APG grid: rows are weekdays and columns weeks, so Left and Right move a week, Up and Down a day.
// Past an edge the key stays put, so the press is handled and the page doesn't scroll.
// Ctrl+Home and Ctrl+End go to the first cell of the first row and the last of the last (APG).
const moveDay = (event: KeyboardEvent, { from, items, rtl }: RovingFocusMoveContext) => {
  const keys = items.map(item => item.key);
  const day = from.key;
  const weekday = weekdayOf(day);
  const row = keys.filter(key => weekdayOf(key) === weekday).sort();
  const corner = event.ctrlKey || event.metaKey;
  const to: Record<string, string | undefined> = {
    ArrowRight: addDays(day, rtl ? -7 : 7),
    ArrowLeft: addDays(day, rtl ? 7 : -7),
    ArrowDown: weekday < 6 ? addDays(day, 1) : undefined,
    ArrowUp: weekday > 0 ? addDays(day, -1) : undefined,
    Home: corner ? keys[0] : row[0],
    End: corner ? keys.at(-1) : row.at(-1),
  };
  if (!(event.key in to)) return undefined;
  const next = to[event.key];
  return next && keys.includes(next) ? next : day;
};

/** A heatmap of days: an APG grid, one tab stop, arrows move focus, Enter, Space or a click selects. */
export const activityHeatmap = definePrimitive({
  name: 'activity-heatmap',
  state: (options: ActivityHeatmapOptions): ActivityHeatmapState => {
    const value = options.value ?? options.defaultValue ?? null;
    return { value, stop: value, active: null, activeLabel: '', maxCount: 10, locale: 'en-US' };
  },
  sync: options => ({ maxCount: options.maxCount ?? 10, locale: options.locale ?? 'en-US' }),
  options: { value: 'string', maxCount: 'number', locale: 'string' },
  api: ctx => {
    const change = createChange(ctx);
    const cells = new Map<string, HTMLElement>();
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      preferred: state => state.value,
      move: moveDay,
    });
    return {
      roving,
      cells,
      select: (day: string, reason: ActivityHeatmapReason = 'item-press', event?: Event) =>
        roving.keys().includes(day) && change('value', day, { reason, event }),
      show: (day: string | null) =>
        ctx.store.set({
          active: day,
          activeLabel: (day && cells.get(day)?.getAttribute('aria-label')) || '',
        }),
    };
  },
  agent: { actions: { setValue: (api, day: string) => api.select(day) } },
  slots: {
    root: {
      role: 'grid',
      on: {
        pointerleave: (_event, ctx) => ctx.api.show(null),
        focusout: (event, ctx) => {
          const to = event.relatedTarget;
          if (!(to instanceof Node && ctx.el.contains(to))) ctx.api.show(null);
        },
      },
    },
    row: { role: 'row' },
    cell: {
      role: 'gridcell',
      focus: 'roving',
      props: slotProps<{ value: string; count: number }>({ value: true, count: true }),
      attrs: (state, view) => {
        const day = String(view.key);
        const count = view.props.count;
        return {
          'aria-label': dayName(day, count, state.locale),
          'aria-selected': state.value === day,
          tabIndex: view.api.roving.tabIndex(state.stop, day),
          'data-level': levelOf(count, state.maxCount),
          'data-active': state.active === day ? '' : undefined,
        };
      },
      press: (ctx, event) => ctx.api.select(String(ctx.key), 'item-press', event),
      on: {
        keydown: (event, ctx) => {
          if (event.key === 'Escape') {
            if (ctx.store.get().active) ctx.api.show(null);
          } else {
            ctx.api.roving.keydown(event);
          }
        },
        focus: (_event, ctx) => ctx.api.show(String(ctx.key)),
        pointerenter: (_event, ctx) => ctx.api.show(String(ctx.key)),
      },
      bind: (el, ctx) => {
        const day = String(ctx.key);
        ctx.api.cells.set(day, el);
        const leave = ctx.api.roving.register(day, el, { disabled: false });
        return () => {
          leave();
          if (ctx.api.cells.get(day) === el) ctx.api.cells.delete(day);
        };
      },
    },
    // A day outside the range that only fills its week's column.
    blank: { attrs: () => ({ 'aria-hidden': 'true' }) },
    // Repeats the focused or hovered cell's name for sighted users, so it's hidden from screen readers.
    tooltip: {
      attrs: state => ({
        'aria-hidden': 'true',
        hidden: state.active === null || undefined,
        'data-state': state.active === null ? 'closed' : 'open',
        'data-floating-content': '',
      }),
      bind: (el, ctx) => {
        let placed: string | null = null;
        let stop: (() => void) | undefined;
        const place = () => {
          const { active } = ctx.store.get();
          if (active === placed) return;
          placed = active;
          stop?.();
          const cell = active ? ctx.api.cells.get(active) : undefined;
          stop = cell ? autoPosition(cell, el, { placement: 'top', strategy: 'fixed' }) : undefined;
        };
        place();
        const unsubscribe = ctx.store.subscribe(place);
        return () => {
          unsubscribe();
          stop?.();
        };
      },
    },
  },
});
