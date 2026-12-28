// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: string values (R333): no `T`, and an option's `value` is a string. An option's `key` may
// be `undefined`, as our `SlotView.key` is, so slots pass their view as it is; a keyless option
// registers under `''`.

import { itemKey, type ListFilter } from '../../collections/listboxEngine';
import { createFilteredListbox } from '../../collections/listboxFilter';
import { listStep } from '../../collections/listboxKeyboard';
import { optionId } from '../../collections/listboxKeys';
import type { ListData } from '../../collections/listData';
import { viewOf } from '../../kernel/narrow';
import { entry } from '../../kernel/store';
import type { FieldOf, ListHighlightDetails, PrimitiveContext, Store } from '../../kernel/types';
import { isTypeaheadKey } from '../../text/typeahead';
import { isApple } from '../focus-and-keys/shortcut';

/**
 * An option as `createListbox` sees it: its key and the props of its newest render. A slot's view
 * is one.
 * @experimental
 */
type ListboxOption = {
  /** The part's key: its `value`, else its `id`. */
  key: string | undefined;
  /** The props of the part's newest render. Without `items`, `label`, `keywords` and `disabled` describe the option. */
  props: {
    value?: string;
    label?: string;
    keywords?: string[];
    disabled?: boolean;
  };
};

/**
 * What `createListbox` takes.
 * @experimental
 */
type ListboxBehaviorOptions<
  State extends object,
  Key extends keyof State & string = keyof State & string,
> = {
  /** The state key that holds the highlighted option's key. Start it at `null`. */
  key: Key;
  /** `"real"` moves focus to the highlighted option. `"virtual"` keeps it where it is, like in an input that points `aria-activedescendant` at `activeId(state)`. Defaults to `"real"`. */
  focus?: 'real' | 'virtual';
  /** The options as data: items, plain strings, groups and separators. Without it, the bound parts are the options, in document order. */
  items?: () => ListData;
  /** The text options are filtered by. Empty shows every option. */
  query?: () => string;
  /** How `query` narrows the options. A function that returns a number ranks them too, best first. Defaults to `"contains"`. */
  filter?: () => ListFilter;
  /** Whether moving past either end wraps around. Defaults to `true`. */
  loop?: () => boolean;
  /** Runs when the highlight moves, with the option's index among those that match, for a virtualizer to scroll to. */
  onHighlight?: (key: string | null, details: ListHighlightDetails) => void;
  /** Runs when the highlight reaches the last option, so the next page can load. */
  onEnd?: () => void;
};

/**
 * A highlight that moves through options with the keys, the way the WAI-ARIA
 * listbox and combobox patterns ask, and options filtered and ranked by a
 * query. Call it once in `api`, keep it on the api for the slots, and wire
 * the option slot:
 *
 * ```ts
 * option: {
 *   role: 'option',
 *   focus: 'active-descendant',
 *   present: (state, view) => view.api.listbox.shows(view),
 *   attrs: (state, view) => view.api.listbox.attrs(state, view),
 *   on: { pointermove: (event, ctx) => ctx.api.listbox.highlight(ctx.key ?? null, { event }) },
 *   bind: (el, ctx) => ctx.api.listbox.bind(el, ctx),
 * }
 * ```
 *
 * With `focus: "virtual"`, the element that keeps focus calls `keydown` and
 * sets `aria-activedescendant` to `activeId(state)`. Choosing an option is
 * yours: write it with `createChange`, or `createSelection` for several.
 * @experimental
 */
function createListbox<
  State extends Record<Key, string | null>,
  // `never` for `ListboxBehavior<State>`, whose type doesn't depend on the key.
  Key extends FieldOf<State, string | null> = never,
>(
  context: Pick<PrimitiveContext<unknown, State>, 'id' | 'store'> &
    Partial<Pick<PrimitiveContext<unknown, State>, 'onConnect'>>,
  options: ListboxBehaviorOptions<State, Key>,
) {
  const { id, store } = context;
  const { key: stateKey } = options;
  // The highlight's own field of the state, which `Key` holds as `string | null`.
  const own: Store<Record<Key, string | null>> = store;
  const focus = options.focus ?? 'real';
  const highlighted = (state: Record<Key, string | null> = own.get()) => state[stateKey];
  // Ours: `SlotView.key` may be undefined.
  const keyOf = (part: ListboxOption) => part.key ?? '';
  let list: HTMLElement | undefined;
  // The end `move` placed the highlight at, which it keeps while options
  // mount after a query change, until anything else moves it.
  let placed: 'first' | 'last' | undefined;
  let queued = false;
  let pointerHighlight = false;
  const metaOf = (part: ListboxOption) => ({
    value: part.props.value ?? keyOf(part),
    label: part.props.label,
    keywords: part.props.keywords,
    disabled: part.props.disabled,
  });
  const engine = createFilteredListbox({
    // Ours: upstream's `onDestroy` is an `onConnect` cleanup.
    onDestroy: context.onConnect && (cleanup => context.onConnect?.(() => cleanup)),
    store: {
      get: () => ({ highlighted: highlighted() }),
      // The engine always sets `highlighted`.
      set: patch =>
        own.set(entry<Record<Key, string | null>, Key>(stateKey, patch.highlighted ?? null)),
    },
    focus,
    items: () => options.items?.(),
    toKey: itemKey,
    filter: () => options.filter?.() ?? 'contains',
    query: () => options.query?.() ?? '',
    rank: () => typeof options.filter?.() === 'function',
    loop: () => options.loop?.() ?? true,
    skipDisabled: true,
    active: () => true,
    container: () => (list?.isConnected ? list : undefined),
    scrollRoot: () => undefined,
    keepInView: () => !pointerHighlight,
    onHighlight: (key, index, event) => options.onHighlight?.(key, { index, event }),
    onLastReached: options.onEnd,
    onRegister() {
      if (!placed || queued) {
        return;
      }
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (placed) {
          place(placed);
        }
      });
    },
  });
  const noItems: ListData = [];

  // An empty list highlights nothing, so Enter and aria-activedescendant
  // never reach an option the query hid.
  function place(step: number | 'first' | 'last', event?: Event) {
    const key = engine.stepKey(step) ?? null;
    if (key !== highlighted()) {
      engine.highlight(key, { event });
    }
  }

  return {
    /** Joins a bound option. Call it from the option slot's `bind` and return its cleanup. */
    bind(el: HTMLElement, part: ListboxOption): () => void {
      if (!list?.isConnected) {
        const found = el.closest('[role="listbox"]');
        list = found instanceof viewOf(el).HTMLElement ? found : undefined;
      }
      const key = keyOf(part);
      const unregister = engine.register(key, el, () => metaOf(part));
      if (focus === 'virtual') {
        return unregister;
      }
      // Focus that lands on an option another way, like Tab or a press, moves the highlight there.
      const focused = () => {
        if (highlighted() !== key) {
          placed = undefined;
          engine.highlight(key, { focus: false });
        }
      };
      el.addEventListener('focus', focused);
      return () => {
        el.removeEventListener('focus', focused);
        unregister();
      };
    },
    /** An option's attributes: its `id`, `data-highlighted` and `aria-disabled`, with `tabindex` for real focus. */
    attrs: (state: State, part: ListboxOption) => ({
      id: optionId(id, keyOf(part)),
      tabindex: focus === 'real' ? '-1' : undefined,
      'data-highlighted': highlighted(state) === keyOf(part) ? '' : undefined,
      'aria-disabled': part.props.disabled ? 'true' : undefined,
    }),
    /** The id of the highlighted option, for `aria-activedescendant` with virtual focus. */
    activeId(state: State): string | undefined {
      const key = highlighted(state);
      return key === null ? undefined : optionId(id, key);
    },
    /**
     * Moves the highlight for the arrows, PageUp and PageDown, and with real
     * focus also Home, End and typing an option's name. Returns the key it
     * moved to, or undefined for a key it leaves alone, like Enter.
     */
    keydown(event: KeyboardEvent): string | undefined {
      const current = highlighted();
      let to: string | undefined;
      if (focus === 'real' && (event.key === 'Home' || event.key === 'End')) {
        to = engine.stepKey(event.key === 'Home' ? 'first' : 'last') ?? undefined;
      } else if (
        focus === 'real' &&
        isTypeaheadKey(event) &&
        (event.key !== ' ' || engine.typing())
      ) {
        to = engine.search(event.key, current)?.key;
        if (to === undefined) {
          return undefined;
        }
      } else {
        const step = listStep(event, { apple: isApple() });
        if (step === undefined) {
          return undefined;
        }
        // Ours: our `stepKey` may answer `null`, which moves nowhere as `undefined` does.
        to = engine.stepKey(step) ?? undefined;
      }
      event.preventDefault();
      placed = undefined;
      engine.highlight(to ?? null, { event });
      return to;
    },
    /** Highlights an option, or none with `null`. With a pointer `event`, the list keeps its scroll position. */
    highlight(key: string | null, { event }: { event?: Event | undefined } = {}): void {
      placed = undefined;
      // The pointer is already on the option, and scrolling to it would fight
      // a wheel that moves options under the pointer.
      pointerHighlight = !!event && 'button' in event;
      try {
        engine.highlight(key, { event });
      } finally {
        pointerHighlight = false;
      }
    },
    /**
     * Moves the highlight by a step, or to the first or last option, and to
     * none when no option matches. The first or last stays there as options
     * mount, like after the query changed.
     */
    move(step: number | 'first' | 'last', event?: Event): void {
      placed = typeof step === 'string' ? step : undefined;
      place(step, event);
    },
    /** The data to render now: `items` filtered by `query`. Empty without `items`. */
    items: (): ListData => engine.visibleData()?.list ?? noItems,
    /** Whether a bound option matches `query`. Options from `items` always do, since `items()` already left the others out. */
    shows: (part: ListboxOption): boolean => engine.matches(keyOf(part), metaOf(part)),
    /** How many options match `query`. */
    count: (): number => engine.count(),
  };
}

/**
 * What `createListbox` returns, for the state it reads.
 * Ours: generic in `State`, since `attrs` and `activeId` take the primitive's state.
 * @experimental
 */
type ListboxBehavior<State extends object = object> = ReturnType<typeof createListbox<State>>;

export { createListbox, type ListboxBehavior, type ListboxBehaviorOptions, type ListboxOption };
