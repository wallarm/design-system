// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { createRovingFocus } from '../../behaviors/focus-and-keys/rovingFocus';
import { orientationOf } from '../../collections/collection';
import { flagWhileBound, keyWhileBound } from '../../collections/listboxParts';
import { type ControllerSubscription, createController } from '../../kernel/controller';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { inDocumentOrder } from '../../kernel/order';
import type { PrimitiveContext } from '../../kernel/types';

/**
 * Which way the events run, which picks the arrow keys that move between them.
 * @experimental
 */
export type TimelineOrientation = 'horizontal' | 'vertical';

/**
 * Where an event stands in a process: done, the one in progress, or still to come.
 * @experimental
 */
export type TimelineStatus = 'complete' | 'current' | 'upcoming';

/**
 * The options `timeline` takes. A component takes them as props on its root.
 * @experimental
 */
export interface TimelineOptions {
  /** Which arrow keys move between events: up and down, or left and right. Defaults to vertical. */
  orientation?: TimelineOrientation;
  /** Whether arrow keys wrap from the last event to the first. Defaults to `true`. */
  loop?: boolean;
  /**
   * Whether the events are a feed that loads more as people scroll, rather than a list. Each
   * event becomes an article with its position, and Page Down and Page Up move between them from
   * anywhere inside one. Defaults to `false`.
   */
  feed?: boolean;
  /**
   * Whether a feed is loading or changing events, which sets `aria-busy` so screen readers wait
   * until it's done. Only a feed reads it. Defaults to `false`.
   */
  busy?: boolean;
  /**
   * Whether events take focus: one tab stop, arrow keys between them (Page Up/Down in a feed).
   * Defaults to `true` (UI SDK). Ours: `false` is a static list, no event focusable and no keys,
   * as the DS Timeline. Read when an event binds: to change it, remount the timeline (a `key`).
   */
  interactive?: boolean;
}

/**
 * The props the `item` slot takes.
 * @experimental
 */
export interface TimelineItemProps {
  /** Names the event for the controller's `focus()`. The React part generates one when left out. */
  value?: string;
  /** Where the event stands in a process. The `"current"` one sets `aria-current="step"` and takes the tab stop first. */
  status?: TimelineStatus;
}

/**
 * The state the root hands render functions and state-based class names.
 * @experimental
 */
export interface TimelineState {
  /** Which way the events run. */
  orientation: TimelineOrientation;
  /** Whether the events are a feed rather than a list. */
  feed: boolean;
  /** Whether a feed is loading or changing events. */
  busy: boolean;
}

/**
 * The state an event and the parts inside it (marker, connector, time, title, description) hand
 * render functions and state-based class names.
 * @experimental
 */
export interface TimelineItemState {
  /** Where the event stands in a process, or `undefined` when it has no status. */
  status: TimelineStatus | undefined;
  /** Which way the events run. */
  orientation: TimelineOrientation;
}

/**
 * The state `timeline` keeps: its options, the tab stop, the events' places and which have a title, time or description.
 * @experimental
 */
export interface TimelineStoreState {
  orientation: TimelineOrientation;
  feed: boolean;
  busy: boolean;
  interactive: boolean;
  stop: string | null;
  first: string | null;
  last: string | null;
  // Only a feed writes these, since a list's places come from its markup.
  positions: Record<string, number>;
  size: number;
  titles: readonly string[];
  times: readonly string[];
  descriptions: readonly string[];
  // Until the root binds, like on a server, each item has a title.
  bound: boolean;
}

const noPositions: Record<string, number> = {};

const itemSelector = '[data-slot="timeline-item"]';

const fromOptions = (options: TimelineOptions) => ({
  orientation: orientationOf(options.orientation, 'vertical'),
  feed: !!options.feed,
  busy: !!options.busy,
  interactive: options.interactive ?? true,
});

const statusAttrs = (status: TimelineStatus | undefined) => ({
  'data-complete': status === 'complete' ? '' : undefined,
  'data-current': status === 'current' ? '' : undefined,
  'data-upcoming': status === 'upcoming' ? '' : undefined,
});

const pageStep = (event: KeyboardEvent) =>
  event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
    ? undefined
    : event.key === 'PageDown'
      ? 1
      : event.key === 'PageUp'
        ? -1
        : undefined;

function timelineApi(ctx: PrimitiveContext<TimelineOptions, TimelineStoreState>) {
  const { store } = ctx;
  const items = () => inDocumentOrder([...ctx.parts()].filter(part => part.slot === 'item'));

  const roving = createRovingFocus(ctx, {
    key: 'stop',
    orientation: () => store.get().orientation,
    loop: () => ctx.options().loop ?? true,
    // Ours: our roving focus prefers a key, so the current event's is found among the bound items.
    preferred: () => items().find(item => item.props.status === 'current')?.key ?? null,
  });

  // Ours: our roving focus has no `onItemsChange`, so an item's bind and cleanup ask for this,
  // once per task.
  function measure() {
    const list = items();
    const keys = list.map(item => item.key);
    for (const part of ctx.parts()) {
      if (part.slot === 'root') part.el.style.setProperty('--timeline-count', String(keys.length));
    }
    list.forEach((item, index) => {
      item.el.style.setProperty('--timeline-index', String(index));
    });
    const { feed } = store.get();
    store.set({
      first: keys[0] ?? null,
      last: keys[keys.length - 1] ?? null,
      positions: feed
        ? Object.fromEntries(keys.map((key, index) => [key, index + 1]))
        : noPositions,
      size: feed ? keys.length : 0,
    });
  }
  let queued = false;
  function remeasure() {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      measure();
    });
  }

  // Arrows move only from the event itself, since a control inside may use them. A feed's Page
  // Down and Page Up move from anywhere in an event, as the APG feed pattern asks.
  function keydown(event: KeyboardEvent, el: HTMLElement) {
    const state = store.get();
    if (!state.interactive || event.defaultPrevented) return;
    const step = state.feed ? pageStep(event) : undefined;
    if (step) {
      const list = items();
      const next = list[list.findIndex(item => item.el === el) + step];
      if (next) {
        event.preventDefault();
        next.el.focus();
      }
      return;
    }
    if (event.target === el && !event.shiftKey) roving.keydown(event);
  }

  return {
    /** Moves focus to an event by its `value`, or to the event that holds the tab stop. */
    focus(value?: string) {
      const key = value ?? store.get().stop ?? items()[0]?.key;
      if (key !== undefined) roving.focus(key);
    },
    /** @internal */
    internal: { roving, measure, remeasure, keydown },
  };
}

/**
 * The timeline's api, which its slots and controller call.
 * @experimental
 */
export type TimelineApi = ReturnType<typeof timelineApi>;

/**
 * A controller from `createTimelineController()`. Pass it as the Root's `controller`.
 * @experimental
 */
export type TimelineController = TimelineApi & ControllerSubscription;

/**
 * Moves focus to an event from outside the timeline, like a "Jump to current step" button. Pass
 * it as the Root's `controller`.
 * @experimental
 */
export const createTimelineController = (): TimelineController => createController<TimelineApi>();

const itemState = (state: TimelineStoreState, props: TimelineItemProps): TimelineItemState => ({
  status: props.status,
  orientation: state.orientation,
});

const itemPartAttrs = (state: TimelineStoreState, props: TimelineItemProps) => ({
  ...statusAttrs(props.status),
  'data-orientation': state.orientation,
});

// A part inside an event takes its value and status from it.
const inside = slotProps<TimelineItemProps>({
  value: { kind: 'string', from: 'item' },
  status: { kind: 'string', from: 'item' },
});

/**
 * A list of dated events, like an activity feed or an order's history: `role="list"` of
 * `listitem`s, or with `feed` a `feed` of `article`s with `aria-posinset`/`aria-setsize` and
 * `aria-busy` while `busy`. Events are one tab stop with arrow keys between them (Page Up/Down in
 * a feed); the `"current"` one has `aria-current="step"` and takes the stop first. A Title names
 * its event, a Time and a Description describe it; the marker and connector are hidden from
 * assistive technology. Items get `data-first`/`data-last` and `--timeline-index`, the root
 * `--timeline-count`. Differs from UI SDK: `interactive: false` makes a static list (no tab stop,
 * no keys, the DS Timeline's); a marker with `decorative={false}` is read (the DS indicator's
 * number); `role` is an attribute, the item's generated value comes from the React part, and the
 * measure runs once per task after items bind or leave.
 * @experimental
 */
export const timeline = definePrimitive({
  name: 'timeline',
  options: {
    orientation: 'string',
    loop: 'boolean',
    feed: 'boolean',
    busy: 'boolean',
    interactive: 'boolean',
  },
  state: (options: TimelineOptions): TimelineStoreState => ({
    ...fromOptions(options),
    stop: null,
    first: null,
    last: null,
    positions: noPositions,
    size: 0,
    titles: [],
    times: [],
    descriptions: [],
    bound: false,
  }),
  sync: fromOptions,
  controlled: [],
  api: timelineApi,
  // It has nothing for an agent to change; its events are page content.
  agent: { shown: () => false },
  slots: {
    root: {
      state: (state): TimelineState => ({
        orientation: state.orientation,
        feed: state.feed,
        busy: state.busy,
      }),
      attrs: state => ({
        role: state.feed ? 'feed' : 'list',
        'aria-busy': state.feed && state.busy ? 'true' : undefined,
        'data-orientation': state.orientation,
        'data-busy': state.feed && state.busy ? '' : undefined,
      }),
      bind(el, { api, store }) {
        api.internal.measure();
        let { feed } = store.get();
        const unflag = flagWhileBound(store, 'bound');
        const unsubscribe = store.subscribe(() => {
          if (store.get().feed !== feed) {
            feed = store.get().feed;
            api.internal.remeasure();
          }
        });
        // Events moved in the page, like a list sorted newest first, change places without
        // binding again, also inside a wrapper.
        const observer =
          typeof MutationObserver === 'undefined'
            ? undefined
            : new MutationObserver(records => {
                const moved = records.some(({ addedNodes }) =>
                  [...addedNodes].some(
                    node =>
                      node instanceof Element &&
                      (node.matches(itemSelector) || !!node.querySelector(itemSelector)),
                  ),
                );
                if (moved) api.internal.remeasure();
              });
        observer?.observe(el, { childList: true, subtree: true });
        return () => {
          observer?.disconnect();
          unflag();
          unsubscribe();
          el.style.removeProperty('--timeline-count');
        };
      },
    },

    item: {
      focus: state => (state.interactive ? 'roving' : { none: 'interactive: false' }),
      props: slotProps<TimelineItemProps>({ value: 'string', status: 'string' }),
      state: (state, { props }) => itemState(state, props),
      attrs: (state, { id, key, props, api }) => {
        const k = String(key);
        const position = state.positions[k];
        const described = [
          state.times.includes(k) && id('time', k),
          state.descriptions.includes(k) && id('description', k),
        ].filter(Boolean);
        return {
          role: state.feed ? 'article' : 'listitem',
          tabIndex: state.interactive ? api.internal.roving.tabIndex(state.stop, k) : undefined,
          'aria-current': props.status === 'current' ? 'step' : undefined,
          'aria-labelledby': !state.bound || state.titles.includes(k) ? id('title', k) : undefined,
          'aria-describedby': described.length ? described.join(' ') : undefined,
          'aria-posinset': position === undefined ? undefined : String(position),
          'aria-setsize': position === undefined ? undefined : String(state.size),
          'data-first': state.first === k ? '' : undefined,
          'data-last': state.last === k ? '' : undefined,
          ...itemPartAttrs(state, props),
        };
      },
      on: {
        keydown: (event, { el, api }) => api.internal.keydown(event, el),
      },
      bind(el, { api, key, store }) {
        const leave = store.get().interactive
          ? api.internal.roving.register(String(key), el, { disabled: false })
          : undefined;
        api.internal.remeasure();
        return () => {
          leave?.();
          el.style.removeProperty('--timeline-index');
          api.internal.remeasure();
        };
      },
      // A status change can move the preferred stop.
      update: (_el, { api, key, store }) => {
        if (store.get().interactive) api.internal.roving.update(String(key), { disabled: false });
      },
    },

    marker: {
      props: slotProps<TimelineItemProps & { decorative?: boolean }>({
        value: { kind: 'string', from: 'item' },
        status: { kind: 'string', from: 'item' },
        decorative: 'boolean',
      }),
      state: (state, { props }) => itemState(state, props),
      attrs: (state, { props }) => ({
        // Ours: `decorative={false}` keeps a marker that says something, like a step number.
        'aria-hidden': props.decorative === false ? undefined : 'true',
        ...itemPartAttrs(state, props),
      }),
    },

    connector: {
      props: inside,
      state: (state, { props }) => itemState(state, props),
      attrs: (state, { props }) => ({ 'aria-hidden': 'true', ...itemPartAttrs(state, props) }),
    },

    time: {
      props: inside,
      state: (state, { props }) => itemState(state, props),
      attrs: (state, { id, key, props }) => ({
        id: id('time', String(key)),
        ...itemPartAttrs(state, props),
      }),
      bind: (_el, { key, store }) => keyWhileBound(store, 'times', String(key)),
    },

    title: {
      props: inside,
      state: (state, { props }) => itemState(state, props),
      attrs: (state, { id, key, props }) => ({
        id: id('title', String(key)),
        ...itemPartAttrs(state, props),
      }),
      bind: (_el, { key, store }) => keyWhileBound(store, 'titles', String(key)),
    },

    description: {
      props: inside,
      state: (state, { props }) => itemState(state, props),
      attrs: (state, { id, key, props }) => ({
        id: id('description', String(key)),
        ...itemPartAttrs(state, props),
      }),
      bind: (_el, { key, store }) => keyWhileBound(store, 'descriptions', String(key)),
    },
  },
});
