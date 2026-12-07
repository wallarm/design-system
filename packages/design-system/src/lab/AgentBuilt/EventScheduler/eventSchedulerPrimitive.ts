import {
  announce,
  type ChangeDetails,
  createChange,
  createDragPreview,
  createDragSession,
  createRovingFocus,
  definePrimitive,
  dragThreshold,
  slotProps,
  spatialMove,
} from '@wallarm-org/behaviors';
import { previewClasses } from './classes';

/** One event on the week: `day` is a day column's `value`, `start` and `end` are minutes from midnight. */
export interface SchedulerEvent {
  id: string;
  title: string;
  day: string;
  start: number;
  end: number;
}

export type EventSchedulerReason = 'drag' | 'keyboard' | 'imperative';

export type EventSchedulerChangeDetails = ChangeDetails<EventSchedulerReason> & {
  /** The id of the event that moved or changed its length. */
  id: string;
};

export interface EventSchedulerOptions {
  value?: SchedulerEvent[] | undefined;
  defaultValue?: SchedulerEvent[] | undefined;
  onValueChange?:
    | ((value: SchedulerEvent[], details: EventSchedulerChangeDetails) => void)
    | undefined;
  /** The first hour row. @defaultValue 8 */
  startHour?: number | undefined;
  /** The hour the last row ends at. @defaultValue 20 */
  endHour?: number | undefined;
  /** Minutes a drag snaps to and a key moves by. @defaultValue 15 */
  step?: number | undefined;
}

export interface EventSchedulerState {
  value: SchedulerEvent[];
  /** The events as a drag would leave them, while one runs. */
  draft: SchedulerEvent[] | null;
  /** The event a pointer moves or resizes. */
  dragging: string | null;
  resizing: string | null;
  /** The event holding the tab stop. */
  stop: string | null;
  startHour: number;
  endHour: number;
  step: number;
}

export const formatTime = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

/** Events laid on a week: moved between days and times by a drag or Alt and the arrows, resized by their bottom edge. */
export const eventScheduler = definePrimitive({
  name: 'event-scheduler',
  state: (options: EventSchedulerOptions): EventSchedulerState => {
    const value = options.value ?? options.defaultValue ?? [];
    return {
      value,
      draft: null,
      dragging: null,
      resizing: null,
      stop: value[0]?.id ?? null,
      startHour: 8,
      endHour: 20,
      step: 15,
    };
  },
  sync: options => ({
    startHour: options.startHour ?? 8,
    endHour: options.endHour ?? 20,
    step: options.step ?? 15,
  }),
  options: { value: 'value', startHour: 'number', endHour: 'number', step: 'number' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, { key: 'stop', move: spatialMove() });
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    const preview = createDragPreview({ className: previewClasses });
    ctx.onConnect(() => preview.stop);

    const parts = (slot: string) =>
      [...ctx.parts()]
        .filter(part => part.slot === slot)
        .sort((a, b) =>
          a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
        );
    const days = () => parts('lane').map(part => part.key);
    const laneOf = (day: string) => parts('lane').find(part => part.key === day)?.el;
    const eventEl = (id: string) => parts('event').find(part => part.key === id)?.el;
    const find = (id: string) => ctx.store.get().value.find(event => event.id === id);

    const snap = (minutes: number) => {
      const { step } = ctx.store.get();
      return Math.round(minutes / step) * step;
    };
    const range = () => {
      const { startHour, endHour } = ctx.store.get();
      return { min: startHour * 60, max: endHour * 60 };
    };
    const minuteAt = (lane: HTMLElement, y: number) => {
      const rect = lane.getBoundingClientRect();
      const { min, max } = range();
      return min + ((y - rect.top) / (rect.height || 1)) * (max - min);
    };
    const dayAt = (x: number) => {
      let best: { day: string; distance: number } | undefined;
      for (const part of parts('lane')) {
        const rect = part.el.getBoundingClientRect();
        const distance = x < rect.left ? rect.left - x : x > rect.right ? x - rect.right : 0;
        if (!best || distance < best.distance) best = { day: part.key, distance };
      }
      return best?.day;
    };

    /** The event placed at `day` and `start`, its length kept and its times inside the hours. */
    const placed = (event: SchedulerEvent, day: string, start: number): SchedulerEvent => {
      const { min, max } = range();
      const length = event.end - event.start;
      const from = Math.min(Math.max(start, min), max - length);
      return { ...event, day, start: from, end: from + length };
    };
    const resized = (event: SchedulerEvent, end: number): SchedulerEvent => {
      const { step } = ctx.store.get();
      return { ...event, end: Math.min(Math.max(end, event.start + step), range().max) };
    };
    const replace = (list: SchedulerEvent[], next: SchedulerEvent) =>
      list.map(event => (event.id === next.id ? next : event));

    const commit = (next: SchedulerEvent, reason: EventSchedulerReason, event?: Event) => {
      const before = find(next.id);
      if (
        !before ||
        (before.day === next.day && before.start === next.start && before.end === next.end)
      )
        return false;
      return change('value', replace(ctx.store.get().value, next), { reason, event, id: next.id });
    };

    const say = (event: SchedulerEvent) => {
      const day =
        parts('heading').find(part => part.key === event.day)?.el.textContent ?? event.day;
      announce(`${event.title}, ${day}, ${formatTime(event.start)} to ${formatTime(event.end)}`);
    };

    /** Alt and the arrows move the event, Shift with Alt and Up or Down changes its end. */
    const keydown = (event: KeyboardEvent, id: string) => {
      if (!event.altKey || !ARROWS.includes(event.key)) return false;
      event.preventDefault();
      const current = find(id);
      if (!current) return true;
      const { step } = ctx.store.get();
      const vertical = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
      let next: SchedulerEvent;
      if (vertical && event.shiftKey) next = resized(current, current.end + vertical * step);
      else if (vertical) next = placed(current, current.day, current.start + vertical * step);
      else {
        const rtl = getComputedStyle(event.target as Element).direction === 'rtl';
        const forward = (event.key === 'ArrowRight') !== rtl;
        const list = days();
        const day = list[list.indexOf(current.day) + (forward ? 1 : -1)];
        if (!day) return true;
        next = placed(current, day, current.start);
      }
      if (commit(next, 'keyboard', event)) say(find(id) ?? next);
      return true;
    };

    const startMove = (el: HTMLElement, down: PointerEvent, id: string) => {
      const event = find(id);
      const lane = event && laneOf(event.day);
      if (!event || !lane || !drags.accepts(down)) return;
      const grab = minuteAt(lane, down.clientY) - event.start;
      let started = false;
      drags.start(el, down, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onStart: () => {
          preview.start(el, down.clientX, down.clientY);
          started = true;
          ctx.store.set({ dragging: id, draft: ctx.store.get().value });
        },
        onMove: ({ x, y }) => {
          preview.move(x, y);
          const day = dayAt(x) ?? event.day;
          const over = laneOf(day);
          if (!over) return;
          const next = placed(event, day, snap(minuteAt(over, y) - grab));
          const { draft } = ctx.store.get();
          const was = draft?.find(item => item.id === id);
          if (was && was.day === next.day && was.start === next.start) return;
          ctx.store.set({ draft: replace(ctx.store.get().value, next) });
        },
        onEnd: (up, canceled) => {
          if (!started) return;
          const next = ctx.store.get().draft?.find(item => item.id === id);
          if (!canceled && next) commit(next, 'drag', up);
          ctx.store.set({ draft: null });
          preview.drop(() => eventEl(id)).then(() => ctx.store.set({ dragging: null }));
        },
      });
    };

    const startResize = (el: HTMLElement, down: PointerEvent, id: string) => {
      const event = find(id);
      const lane = event && laneOf(event.day);
      if (!event || !lane || !drags.accepts(down)) return;
      let started = false;
      drags.start(el, down, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onStart: () => {
          started = true;
          ctx.store.set({ resizing: id, draft: ctx.store.get().value });
        },
        onMove: ({ y }) => {
          const next = resized(event, snap(minuteAt(lane, y)));
          ctx.store.set({ draft: replace(ctx.store.get().value, next) });
        },
        onEnd: (up, canceled) => {
          if (!started) return;
          const next = ctx.store.get().draft?.find(item => item.id === id);
          if (!canceled && next) commit(next, 'drag', up);
          ctx.store.set({ draft: null, resizing: null });
        },
      });
    };

    return {
      roving,
      keydown,
      startMove,
      startResize,
      setValue: (value: SchedulerEvent[]) =>
        change('value', value, { reason: 'imperative', id: '' }),
      /** Moves an event to a day column and a start time in minutes, as a drag would drop it. */
      moveEvent: (id: string, day: string, start: number) => {
        const event = find(id);
        if (!event || !days().includes(day) || !Number.isFinite(start)) return false;
        return commit(placed(event, day, snap(start)), 'imperative');
      },
      /** Moves an event's end to a time in minutes, as its bottom edge would. */
      resizeEvent: (id: string, end: number) => {
        const event = find(id);
        if (!event || !Number.isFinite(end)) return false;
        return commit(resized(event, snap(end)), 'imperative');
      },
    };
  },
  agent: {
    actions: {
      moveEvent: (api, id: string, day: string, start: number) => api.moveEvent(id, day, start),
      resizeEvent: (api, id: string, end: number) => api.resizeEvent(id, end),
    },
    items: (_api, state) => state.value.map(event => ({ value: event.id, label: event.title })),
  },
  slots: {
    root: {
      role: 'group',
      attrs: state => ({
        style: { '--scheduler-hours': String(state.endHour - state.startHour) },
        'data-dragging': state.dragging || state.resizing ? '' : undefined,
      }),
    },
    axis: {
      attrs: () => ({ 'aria-hidden': 'true' }),
    },
    hour: {
      props: slotProps<{ value: string }>({ value: true }),
    },
    day: {
      role: 'group',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (_state, view) => ({ 'aria-labelledby': view.id('heading', view.key) }),
    },
    heading: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (_state, view) => ({ id: view.id('heading', view.key) }),
    },
    lane: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'data-drop-target':
          state.dragging && state.draft?.find(item => item.id === state.dragging)?.day === view.key
            ? ''
            : undefined,
      }),
    },
    event: {
      role: 'button',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const event = (state.draft ?? state.value).find(item => item.id === view.key);
        const { startHour, endHour } = state;
        const total = (endHour - startHour) * 60;
        const top = event ? ((event.start - startHour * 60) / total) * 100 : 0;
        const height = event ? ((event.end - event.start) / total) * 100 : 0;
        return {
          type: 'button',
          tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
          'aria-keyshortcuts':
            'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight Shift+Alt+ArrowUp Shift+Alt+ArrowDown',
          'data-dragging': state.dragging === view.key ? '' : undefined,
          'data-resizing': state.resizing === view.key ? '' : undefined,
          'data-short': event && event.end - event.start < 45 ? '' : undefined,
          style: { '--event-top': `${top}%`, '--event-height': `${height}%` },
        };
      },
      on: {
        keydown: (event, { api, key }) => {
          if (!api.keydown(event, String(key))) api.roving.keydown(event);
        },
        pointerdown: (event, { api, el, key }) => {
          api.startMove(el, event, String(key));
        },
      },
      bind: (el, { api, key }) => api.roving.register(String(key), el, { disabled: false }),
    },
    time: {},
    handle: {
      props: slotProps<{ value?: string }>({ value: { kind: 'key', from: 'event' } }),
      attrs: () => ({ 'aria-hidden': 'true' }),
      on: {
        pointerdown: (event, { api, el, key }) => {
          api.startResize(el, event, String(key));
        },
      },
    },
  },
});
