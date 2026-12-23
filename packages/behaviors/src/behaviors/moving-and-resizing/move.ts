// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Moving items in two dimensions: cards on a board, nodes on a canvas, windows on a desktop. A
// pointer drags one item, or every selected item with it, through a draft offset in state that the
// items paint straight from the store, so a drag renders nothing; the drop commits every position
// in one change, and Escape puts them back. The keyboard nudges with Alt and the arrows, and screen
// readers hear where each item went.
import { entry } from '../../kernel/store';
import type { PrimitiveContext, StateKey, Store } from '../../kernel/types';
import { createDragSession, dragThreshold } from '../drag-and-drop/drag';
import { paintStyle } from '../motion/paintStyle';
import { announce } from '../platform/announce';

/**
 * Where an item is, in the units your positions use, usually CSS pixels.
 * @stable
 */
type MovePoint = { x: number; y: number };

/**
 * A line a dragged item lines up with, from one point to another in the units your positions use,
 * for a guide drawn while the drag holds it.
 * @experimental
 */
type SnapGuide = { x1: number; y1: number; x2: number; y2: number };

/**
 * The items a pointer is dragging and how far, kept in state under `MoveOptions.draft`.
 * @stable
 */
type MoveDraft = {
  keys: string[];
  dx: number;
  dy: number;
  /** The lines `snap` says the items line up with now. */
  guides?: SnapGuide[];
};

/**
 * Why positions changed: a pointer drag, a keyboard nudge, or a call from code.
 * @stable
 */
type MoveReason = 'drag' | 'move-key' | 'imperative';

type MoveDetails = { reason: MoveReason; event?: Event };

/**
 * What happened, for the message screen readers hear.
 * @experimental
 */
type MoveMessage = {
  /** The keys that moved. */
  keys: string[];
  /** What the first is called, from `label`, else its key. */
  label: string;
  /** Where the first is now. */
  at: MovePoint;
};

/**
 * How `createMove` reads and changes positions.
 * @experimental
 */
type MoveOptions<
  State extends object,
  Key extends string = StateKey<State, Record<string, MovePoint> | undefined>,
  Draft extends string = StateKey<State, MoveDraft | null | undefined>,
> = {
  /** The state key that holds every item's position, a `Record<string, MovePoint>`. */
  key: Key;
  /**
   * The state key that holds the `MoveDraft` while a pointer drags. Start it at `null`. Paint it
   * with `bindStyle` in the item slot's `bind`, so a drag renders nothing (UI SDK lists the key in
   * `live`; we have no `live`).
   */
  draft: Draft;
  /**
   * Asks for new positions and returns whether they went through. Pass the primitive's change:
   * `set: (value, details) => change('positions', value, details)`.
   */
  set: (value: Record<string, MovePoint>, details: MoveDetails) => boolean;
  /** The keys that move together with the one pressed, like the selection when it holds it. Defaults to that one key. */
  group?: (key: string) => string[];
  /** The grid a dropped position lands on, and how far Alt with an arrow nudges. Defaults to 1. */
  step?: () => number;
  /** How far Alt with Shift and an arrow nudges. Defaults to ten steps. */
  largeStep?: () => number;
  /**
   * How many screen pixels one unit of position takes, like a canvas's zoom, so a drag follows the
   * pointer when the items are scaled. Defaults to 1.
   */
  scale?: () => number;
  /** Keeps positions inside a box, like the board's size minus a card's. */
  bounds?: (key: string) => { minX: number; minY: number; maxX: number; maxY: number } | undefined;
  /**
   * Changes how far a drag moves its items on every step, to pull them onto something near, like
   * another item's edge or a line they slide along. Return the offset to use, with the `guides` to
   * show while it holds. `details.event` is the pointer move, to read a held key from, like Alt to
   * place freely. The drop still lands on `step` and inside `bounds`.
   */
  snap?: (
    offset: { dx: number; dy: number },
    details: { keys: string[]; event: PointerEvent },
  ) => { dx: number; dy: number; guides?: SnapGuide[] };
  /**
   * Runs each time a drag changes the draft: as it starts, on every step, and with `null` when it
   * ends, before a drop commits. For something outside to follow the drag, like another person's
   * screen.
   */
  onDraftChange?: (draft: MoveDraft | null, details: { event: PointerEvent }) => void;
  /** Whether an item can't be moved. */
  disabled?: (key: string) => boolean;
  /** The name screen readers hear for an item. */
  label?: (key: string) => string | undefined;
  /** The text screen readers hear after a move. Defaults to English. */
  message?: (message: MoveMessage) => string;
};

/**
 * The English messages `createMove` announces unless you pass `message`.
 * @experimental
 */
function moveMessage({ keys, label, at }: MoveMessage) {
  return `${keys.length > 1 ? `${keys.length} items` : label} moved to ${at.x}, ${at.y}.`;
}

const arrows: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

/**
 * Lets users move a slot's parts in two dimensions, by dragging them and with Alt and the arrows.
 * Call it once in `api`, keep it on the api, and wire the item slot:
 *
 * ```ts
 * card: {
 *   on: {
 *     keydown: (event, { api, props }) => {
 *       if (!api.move.keydown(event, props.value)) api.roving.keydown(event);
 *     },
 *     pointerdown: (event, { el, api, props }) => api.move.pointerdown(event, props.value, el),
 *   },
 *   bind: (el, { api, props }) => api.move.bindStyle(el, props.value),
 * }
 * ```
 *
 * While a pointer drags, `style(state, key)` gives the dragged items a `translate` and `--move-x`
 * and `--move-y`, and `dragging(state, key)` says which are moving. The drop commits once, with
 * every moved key, through `set`.
 * @stable
 */
function createMove<
  State extends Record<Key, Record<string, MovePoint> | undefined> &
    Record<Draft, MoveDraft | null | undefined>,
  Key extends string = StateKey<State, Record<string, MovePoint> | undefined>,
  Draft extends string = StateKey<State, MoveDraft | null | undefined>,
>(
  context: Pick<PrimitiveContext<unknown, State>, 'store' | 'onConnect'>,
  options: MoveOptions<State, Key, Draft>,
) {
  const { store } = context;
  // The draft's own field of the state, which `Draft` holds as a `MoveDraft`.
  const drafts: Store<Record<Draft, MoveDraft | null | undefined>> = store;
  const positions = (): Record<string, MovePoint> => store.get()[options.key] ?? {};
  const draftOf = (state: State) => state[options.draft];
  const setDraft = (draft: MoveDraft | null, event: PointerEvent) => {
    drafts.set(entry(options.draft, draft));
    options.onDraftChange?.(draft, { event });
  };
  // UI SDK passes `onDestroy`; ours ends a running drag on each disconnect.
  const drags = createDragSession(cancel => context.onConnect(() => cancel));

  const group = (key: string) =>
    (options.group?.(key) ?? [key]).filter(k => !options.disabled?.(k));
  const place = (key: string, x: number, y: number, round: number) => {
    let point = { x: Math.round(x / round) * round, y: Math.round(y / round) * round };
    const box = options.bounds?.(key);
    if (box) {
      point = {
        x: Math.min(box.maxX, Math.max(box.minX, point.x)),
        y: Math.min(box.maxY, Math.max(box.minY, point.y)),
      };
    }
    return point;
  };

  const api = {
    /** Moves items by an offset, in one change. Returns whether it went through. */
    moveBy(
      keys: string[],
      dx: number,
      dy: number,
      details: MoveDetails = { reason: 'imperative' },
    ) {
      const current = positions();
      const next = { ...current };
      const round = details.reason === 'imperative' ? 1 : (options.step?.() ?? 1);
      for (const key of keys) {
        const at = current[key] ?? { x: 0, y: 0 };
        next[key] = place(key, at.x + dx, at.y + dy, round);
      }
      if (keys.every(key => next[key]?.x === current[key]?.x && next[key]?.y === current[key]?.y)) {
        return false;
      }
      const done = options.set(next, details);
      const first = keys[0];
      const at = first === undefined ? undefined : next[first];
      if (done && first !== undefined && at) {
        const label = options.label?.(first) ?? first;
        announce((options.message ?? moveMessage)({ keys, label, at }), { priority: 'assertive' });
      }
      return done;
    },
    /** Moves one item to a point. */
    moveTo(key: string, point: MovePoint, details: MoveDetails = { reason: 'imperative' }) {
      const at = positions()[key] ?? { x: 0, y: 0 };
      return api.moveBy([key], point.x - at.x, point.y - at.y, details);
    },
    /** Alt with an arrow nudges the item's group. Returns whether it handled the key. */
    keydown(event: KeyboardEvent, key: string) {
      const direction = arrows[event.key];
      if (!direction || !event.altKey || options.disabled?.(key)) return false;
      event.preventDefault();
      const step = options.step?.() ?? 1;
      const by = event.shiftKey ? (options.largeStep?.() ?? step * 10) : step;
      api.moveBy(group(key), direction[0] * by, direction[1] * by, { reason: 'move-key', event });
      return true;
    },
    /** Starts a drag once the pointer moves past `dragThreshold`, so a click stays a click. Escape puts the items back. */
    pointerdown(event: PointerEvent, key: string, el: HTMLElement) {
      if (!drags.accepts(event) || options.disabled?.(key)) return;
      // Offsets count from the press, so the item keeps up with the pointer past the threshold.
      const startX = event.clientX;
      const startY = event.clientY;
      drags.start(el, event, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onStart: start => setDraft({ keys: group(key), dx: 0, dy: 0 }, start),
        onMove: ({ x, y, event: move }) => {
          const draft = draftOf(store.get());
          if (!draft) return;
          const scale = options.scale?.() ?? 1;
          const offset = { dx: (x - startX) / scale, dy: (y - startY) / scale };
          const { keys } = draft;
          setDraft({ keys, ...(options.snap?.(offset, { keys, event: move }) ?? offset) }, move);
        },
        onEnd: (end, canceled) => {
          const draft = draftOf(store.get());
          if (!draft) return;
          setDraft(null, end);
          if (!canceled && (draft.dx || draft.dy)) {
            api.moveBy(draft.keys, draft.dx, draft.dy, { reason: 'drag', event: end });
          }
        },
      });
    },
    /** Whether a pointer is dragging the item. */
    dragging(state: State, key: string) {
      return !!draftOf(state)?.keys.includes(key);
    },
    /** The dragged item's offset, as a `style` attribute value, or `undefined`. */
    style(state: State, key: string) {
      const draft = draftOf(state);
      if (!draft?.keys.includes(key)) return undefined;
      return `translate:${draft.dx}px ${draft.dy}px;--move-x:${draft.dx}px;--move-y:${draft.dy}px`;
    },
    /**
     * Paints `style(state, key)` on the item now and on each store change, without a React render,
     * and clears it when the drag ends: our stand-in for UI SDK's `live` slot. Call it from the
     * item slot's `bind`; returns the cleanup. Our addition, not in UI SDK.
     */
    bindStyle(el: HTMLElement, key: string) {
      return paintStyle(el, () => api.style(store.get(), key), store.subscribe);
    },
  };
  return api;
}

export {
  createMove,
  type MoveDraft,
  type MoveMessage,
  type MoveOptions,
  type MovePoint,
  type MoveReason,
  moveMessage,
  type SnapGuide,
};
