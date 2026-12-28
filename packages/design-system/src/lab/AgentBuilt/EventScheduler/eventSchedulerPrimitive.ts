import {
  announce,
  bindDragPreview,
  type ChangeDetails,
  createAutoScroll,
  createChange,
  createDragSession,
  createRovingFocus,
  type DragPreview,
  definePrimitive,
  dragThreshold,
  keepFocus,
  settleDraft,
  slotProps,
  spatialMove,
} from '@wallarm-org/behaviors';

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
  /** The events as the move under way would leave them: a drag, or an event picked up with the keyboard. */
  draft: SchedulerEvent[] | null;
  /** The event picked up with Space or Enter, which the arrows move. */
  grabbed: string | null;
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

/**
 * Events laid on a week: moved between days and times by a drag, or picked up with Space or Enter
 * and moved with the arrows, resized by their bottom edge. A move shows in a draft and commits once, on the drop.
 */
export const eventScheduler = definePrimitive({
  name: 'event-scheduler',
  state: (options: EventSchedulerOptions): EventSchedulerState => {
    const value = options.value ?? options.defaultValue ?? [];
    return {
      value,
      draft: null,
      grabbed: null,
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
    // What a pointer drag leaves on the page, its preview and auto-scroll, which a disconnect mid-drag cleans up.
    let release: (() => void) | undefined;
    ctx.onConnect(() => () => release?.());
    const get = () => ctx.store.get();

    const parts = (slot: string) =>
      [...ctx.parts()]
        .filter(part => part.slot === slot)
        .sort((a, b) =>
          a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
        );
    const days = () => parts('lane').map(part => part.key);
    const laneOf = (day: string) => parts('lane').find(part => part.key === day)?.el;
    const eventEl = (id: string) => parts('event').find(part => part.key === id)?.el;
    const find = (id: string) => get().value.find(event => event.id === id);
    const drafted = (id: string) => (get().draft ?? get().value).find(event => event.id === id);
    const moving = (state: EventSchedulerState) =>
      state.grabbed ?? state.dragging ?? state.resizing;

    const snap = (minutes: number) => {
      const { step } = get();
      return Math.round(minutes / step) * step;
    };
    const range = () => {
      const { startHour, endHour } = get();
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
      const { step } = get();
      return { ...event, end: Math.min(Math.max(end, event.start + step), range().max) };
    };
    const replace = (list: SchedulerEvent[], next: SchedulerEvent) =>
      list.map(event => (event.id === next.id ? next : event));
    const same = (a: SchedulerEvent, b: SchedulerEvent) =>
      a.day === b.day && a.start === b.start && a.end === b.end;

    const commit = (next: SchedulerEvent, reason: EventSchedulerReason, event?: Event) => {
      const before = find(next.id);
      if (!before || same(before, next)) return false;
      return change('value', replace(get().value, next), { reason, event, id: next.id });
    };

    const say = (type: 'grab' | 'move' | 'drop' | 'cancel' | 'moved', event: SchedulerEvent) => {
      const day =
        parts('heading').find(part => part.key === event.day)?.el.textContent ?? event.day;
      const at = `${day}, ${formatTime(event.start)} to ${formatTime(event.end)}`;
      const text = {
        grab: `Picked up ${event.title}, ${at}.`,
        move: `${event.title}, ${at}.`,
        drop: `Dropped ${event.title} at ${at}.`,
        cancel: `Moved ${event.title} back to ${at}.`,
        moved: `Moved ${event.title} to ${at}.`,
      }[type];
      announce(text, { priority: 'assertive' });
    };
    // A move to another day renders the event in another lane, as a new element.
    const refocus = (id: string) => {
      keepFocus(() => eventEl(id));
      requestAnimationFrame(() =>
        eventEl(id)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }),
      );
    };

    /** The event as an arrow leaves it: Up and Down by a step, with Shift its end, Left and Right a day. */
    const stepped = (current: SchedulerEvent, event: KeyboardEvent) => {
      if (!ARROWS.includes(event.key)) return;
      const { step } = get();
      const vertical = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
      if (vertical && event.shiftKey) return resized(current, current.end + vertical * step);
      if (vertical) return placed(current, current.day, current.start + vertical * step);
      const { target } = event;
      const rtl = target instanceof Element && getComputedStyle(target).direction === 'rtl';
      const forward = (event.key === 'ArrowRight') !== rtl;
      const list = days();
      const day = list[list.indexOf(current.day) + (forward ? 1 : -1)];
      return day ? placed(current, day, current.start) : null;
    };

    /** Shows the moving event at `next` in the draft, and says where it is. */
    const show = (next: SchedulerEvent) => {
      const was = drafted(next.id);
      if (was && same(was, next)) return false;
      ctx.store.set({ draft: replace(get().value, next) });
      say('move', next);
      return true;
    };

    const grab = (id: string, as: 'grabbed' | 'dragging' | 'resizing') => {
      const event = find(id);
      if (!event) return false;
      const patch: Partial<EventSchedulerState> = { draft: get().value };
      patch[as] = id;
      ctx.store.set(patch);
      if (as !== 'resizing') say('grab', event);
      return true;
    };
    const clear = { grabbed: null, dragging: null, resizing: null };

    /** Commits the moving event where the draft shows it: one change, kept on screen until a controlled value takes it. */
    const drop = (reason: EventSchedulerReason, event?: Event) => {
      const state = get();
      const id = moving(state);
      const next = id ? state.draft?.find(item => item.id === id) : undefined;
      if (!id || !next) return;
      const before = state.value;
      const original = find(id);
      const changed = !!original && !same(original, next);
      ctx.store.set(clear);
      if (changed && !commit(next, reason, event)) {
        ctx.store.set({ draft: null });
        if (original) say('cancel', original);
        return;
      }
      say(state.resizing === id ? 'moved' : 'drop', next);
      const dropped = state.draft;
      settleDraft(
        ctx.store,
        () => get().value,
        before,
        () => {
          if (get().draft === dropped) ctx.store.set({ draft: null });
        },
      );
    };

    /** Puts the moving event back where it was. */
    const cancel = () => {
      const id = moving(get());
      if (!id) return;
      ctx.store.set({ ...clear, draft: null });
      const original = find(id);
      if (original) say('cancel', original);
    };

    /**
     * Space or Enter picks the event up; while it's up, the arrows move it in the draft
     * (Shift with Up or Down changes its end), Space or Enter drops it, Escape puts it back
     * and Tab puts it back and moves on. Alt and the arrows move it at once, one step.
     * Returns whether it handled the key; every other key is swallowed while it's up.
     */
    const keydown = (event: KeyboardEvent, id: string) => {
      const state = get();
      if (event.defaultPrevented || state.dragging || state.resizing) return !!moving(state);
      if (state.grabbed && state.grabbed !== id) cancel();
      if (state.grabbed !== id) {
        if (event.altKey) {
          const current = find(id);
          const next = current && stepped(current, event);
          if (next === undefined) return false;
          event.preventDefault();
          if (next && commit(next, 'keyboard', event)) {
            // A controlled value arrives later; `next` is where it went.
            say('moved', next);
            refocus(id);
          }
          return true;
        }
        if ((event.key !== ' ' && event.key !== 'Enter') || event.ctrlKey || event.metaKey) {
          return false;
        }
        event.preventDefault();
        return grab(id, 'grabbed');
      }
      if (event.key === 'Tab') {
        cancel();
        return true;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        // A popup around the scheduler would close on the same press.
        event.stopPropagation();
        cancel();
        refocus(id);
        return true;
      }
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        drop('keyboard', event);
        refocus(id);
        return true;
      }
      const current = drafted(id);
      const next = current && stepped(current, event);
      if (next !== undefined) event.preventDefault();
      if (next && show(next)) refocus(id);
      return true;
    };

    /** Follows a pointer drag: `place` runs on each move and each auto-scrolled frame, from the latest point. */
    const follow = (
      el: HTMLElement,
      down: PointerEvent,
      id: string,
      as: 'dragging' | 'resizing',
      place: (x: number, y: number) => SchedulerEvent | undefined,
    ) => {
      if (!drags.accepts(down) || !find(id)) return;
      if (get().grabbed) cancel();
      let point = { x: down.clientX, y: down.clientY };
      let preview: DragPreview | undefined;
      let started = false;
      const update = () => {
        const next = place(point.x, point.y);
        if (!next || !show(next)) return;
        // The copy's times follow the slot it would drop in.
        const time = preview?.el.querySelector('[data-slot="event-scheduler-time"]');
        const text = time?.querySelector('bdi') ?? time;
        if (text) text.textContent = `${formatTime(next.start)} – ${formatTime(next.end)}`;
      };
      const scroll = createAutoScroll({ ignore: () => preview?.el, onScroll: update });
      release = () => {
        scroll.stop();
        preview?.remove();
        preview = undefined;
        release = undefined;
      };
      drags.start(el, down, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onStart: () => {
          started = grab(id, as);
          if (!started) return false;
          // The copy is the event in flight; the event itself shows where it would drop.
          if (as !== 'dragging') return;
          preview = bindDragPreview(el, point);
          preview.el.removeAttribute('data-dragging');
          preview.el.removeAttribute('data-moving');
          // Test ids stay unique to the event itself.
          for (const node of [preview.el, ...preview.el.querySelectorAll('[data-testid]')]) {
            node.removeAttribute('data-testid');
          }
        },
        onMove: ({ x, y, event }) => {
          event.preventDefault();
          point = { x, y };
          preview?.move(x, y);
          scroll.update(x, y);
          update();
        },
        onEnd: (up, canceled) => {
          release?.();
          if (!started) return;
          if (canceled) cancel();
          else drop('drag', up);
        },
      });
    };

    const startMove = (el: HTMLElement, down: PointerEvent, id: string) => {
      const event = find(id);
      const lane = event && laneOf(event.day);
      if (!event || !lane) return;
      // Where in the event it was pressed, in minutes, so the pressed point stays under the pointer.
      const grabAt = minuteAt(lane, down.clientY) - event.start;
      follow(el, down, id, 'dragging', (x, y) => {
        const day = dayAt(x) ?? event.day;
        const over = laneOf(day);
        return over ? placed(event, day, snap(minuteAt(over, y) - grabAt)) : undefined;
      });
    };

    const startResize = (el: HTMLElement, down: PointerEvent, id: string) => {
      const event = find(id);
      if (!event) return;
      follow(el, down, id, 'resizing', (_x, y) => {
        const lane = laneOf(event.day);
        return lane ? resized(event, snap(minuteAt(lane, y))) : undefined;
      });
    };

    return {
      roving,
      keydown,
      startMove,
      startResize,
      /** Picks an event up, as Space does. Returns whether it did. */
      grab: (id: string) => !moving(get()) && grab(id, 'grabbed'),
      /** Drops the picked-up event where the draft shows it. */
      drop: (event?: Event) => drop('keyboard', event),
      /** Puts the picked-up event back. */
      cancel,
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
        'data-moving': state.grabbed ? '' : undefined,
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
      attrs: (state, view) => {
        const moving = state.grabbed ?? state.dragging;
        return {
          'data-drop-target':
            moving && state.draft?.find(item => item.id === moving)?.day === view.key
              ? ''
              : undefined,
        };
      },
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
            'Space Enter Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight Shift+Alt+ArrowUp Shift+Alt+ArrowDown',
          'data-moving':
            state.grabbed === view.key || state.dragging === view.key || state.resizing === view.key
              ? ''
              : undefined,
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
