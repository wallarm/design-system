// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Rectangle selection: drag on empty space and every item the rectangle touches is selected, like on
// a desktop or a design canvas. Shift adds to what was selected. The rectangle lives in state, and
// the rectangle and the items paint it straight from the store, so drawing renders nothing; the
// selection commits once, when the pointer lifts. Escape lets go without selecting.
import { isSameKeys } from '../../collections/listboxRange';
import { entry } from '../../kernel/store';
import type { PrimitiveContext, StateKey, Store } from '../../kernel/types';
import { createDragSession, dragThreshold } from '../drag-and-drop/drag';
import { paintStyle } from '../motion/paintStyle';
import { announce } from '../platform/announce';

/**
 * The rectangle being drawn, relative to the surface, and what it selects so far.
 * @stable
 */
type LassoDraft = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  keys: string[];
};

/**
 * How `createLasso` finds items and changes the selection.
 * @experimental
 */
type LassoOptions<
  State extends object,
  Draft extends string = StateKey<State, LassoDraft | null | undefined>,
> = {
  /**
   * The state key that holds the `LassoDraft` while one is drawn. Start it at `null`. Paint it with
   * `bindStyle` and `bindItem`, so drawing renders nothing (UI SDK lists the key in `live`; we have
   * no `live`).
   */
  draft: Draft;
  /** The selection now, which Shift adds to. */
  selected: () => string[];
  /** Asks for a new selection. Pass the primitive's change. */
  set: (keys: string[], details: { reason: 'lasso'; event?: Event }) => boolean;
  /** Whether an item can be selected. Defaults to every item. */
  selectable?: (key: string) => boolean;
  /** What screen readers hear when the rectangle lifts. Defaults to English. */
  message?: (count: number) => string;
};

type Box = { left: number; top: number; right: number; bottom: number };

const touches = (a: Box, b: Box) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/**
 * Lets users select a slot's parts by drawing a rectangle on the surface around them. Call it once
 * in `api`, start it from the surface's `pointerdown` when the press lands on the surface itself,
 * and bind the items and the rectangle:
 *
 * ```ts
 * root: {
 *   on: { pointerdown: (event, { el, api }) => { if (event.target === el) api.lasso.pointerdown(event, el); } },
 * },
 * shape: { bind: (el, { api, props }) => api.lasso.bindItem(el, props.value) },
 * // Render it always: its style hides it until a rectangle is drawn.
 * lasso: { bind: (el, { api }) => api.lasso.bindStyle(el) },
 * ```
 *
 * Item boxes are read once, when the drag starts, so drawing measures nothing. UI SDK finds the
 * items by an option `slot`; our kernel has no parts registry, so items join with `bindItem`.
 * @stable
 */
function createLasso<
  State extends Record<Draft, LassoDraft | null | undefined>,
  Draft extends string = StateKey<State, LassoDraft | null | undefined>,
>(
  context: Pick<PrimitiveContext<unknown, State>, 'store' | 'onConnect'>,
  options: LassoOptions<State, Draft>,
) {
  const { store } = context;
  // The draft's own field of the state, which `Draft` holds as a `LassoDraft`.
  const drafts: Store<Record<Draft, LassoDraft | null | undefined>> = store;
  const draftOf = (state: State) => state[options.draft];
  const setDraft = (draft: LassoDraft | null) => drafts.set(entry(options.draft, draft));
  // UI SDK passes `onDestroy`; ours ends a running drag on each disconnect.
  const drags = createDragSession(cancel => context.onConnect(() => cancel));
  const items = new Map<string, HTMLElement>();

  // Document order, as UI SDK's `elements` gives them, so the keys come out in that order.
  const ordered = () =>
    [...items]
      .filter(([, el]) => el.isConnected)
      .sort(([, a], [, b]) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      );

  /** Paints the store on `el` now and on each change; returns the cleanup. */
  const follow = (paint: () => void, clear: () => void) => {
    paint();
    const unsubscribe = store.subscribe(paint);
    return () => {
      unsubscribe();
      clear();
    };
  };

  const api = {
    /** Starts a rectangle on `surface` once the pointer moves past `dragThreshold`. Escape lets go without selecting. */
    pointerdown(event: PointerEvent, surface: HTMLElement) {
      if (!drags.accepts(event)) return;
      const box = surface.getBoundingClientRect();
      const x0 = event.clientX - box.left;
      const y0 = event.clientY - box.top;
      const base = event.shiftKey ? options.selected() : [];
      const boxes = ordered()
        .filter(([key]) => options.selectable?.(key) ?? true)
        .map(([key, el]) => {
          const r = el.getBoundingClientRect();
          return {
            key,
            rect: {
              left: r.left - box.left,
              top: r.top - box.top,
              right: r.right - box.left,
              bottom: r.bottom - box.top,
            },
          };
        });
      drags.start(surface, event, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onMove: ({ x, y }) => {
          const x1 = x - box.left;
          const y1 = y - box.top;
          const rect = {
            left: Math.min(x0, x1),
            top: Math.min(y0, y1),
            right: Math.max(x0, x1),
            bottom: Math.max(y0, y1),
          };
          const hit = boxes.filter(item => touches(rect, item.rect)).map(item => item.key);
          setDraft({ ...rect, keys: [...new Set([...base, ...hit])] });
        },
        onEnd: (end, canceled) => {
          const draft = draftOf(store.get());
          setDraft(null);
          // UI SDK's change ignores a list with the same keys; ours compares by identity.
          if (!draft || canceled || isSameKeys(options.selected(), draft.keys)) return;
          if (options.set(draft.keys, { reason: 'lasso', event: end })) {
            const count = draft.keys.length;
            announce(
              options.message?.(count) ?? `${count} ${count === 1 ? 'item' : 'items'} selected.`,
            );
          }
        },
      });
    },
    /** Whether the rectangle touches an item now. */
    touches(state: State, key: string) {
      return !!draftOf(state)?.keys.includes(key);
    },
    /** The rectangle as a `style` attribute for its part, hidden while none is drawn. */
    style(state: State) {
      const draft = draftOf(state);
      if (!draft) return 'display:none';
      return `position:absolute;pointer-events:none;left:${draft.left}px;top:${draft.top}px;width:${draft.right - draft.left}px;height:${draft.bottom - draft.top}px`;
    },
    /**
     * Paints `style` on the rectangle now and on each store change, without a React render: our
     * stand-in for UI SDK's `live` slot. Call it from the rectangle slot's `bind`; returns the
     * cleanup. Our addition, not in UI SDK.
     */
    bindStyle(el: HTMLElement) {
      return paintStyle(el, () => api.style(store.get()), store.subscribe);
    },
    /**
     * Makes `el` an item the rectangle selects as `key`, and paints `data-lassoed` on it while the
     * rectangle touches it, without a React render (UI SDK's item `live`). Call it from the item
     * slot's `bind`; returns the cleanup. Our addition, not in UI SDK.
     */
    bindItem(el: HTMLElement, key: string) {
      items.set(key, el);
      return follow(
        () => el.toggleAttribute('data-lassoed', api.touches(store.get(), key)),
        () => {
          if (items.get(key) === el) items.delete(key);
          el.removeAttribute('data-lassoed');
        },
      );
    },
  };
  return api;
}

/**
 * What `createLasso` returns.
 * @experimental
 */
type Lasso = ReturnType<typeof createLasso>;

export { createLasso, type Lasso, type LassoDraft, type LassoOptions };
