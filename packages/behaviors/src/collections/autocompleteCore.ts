// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: string values (R333). Through the seam table: `afterBind` is a `queueMicrotask` once per
// batch writing the `mounts` counter; `keepListing` refreshes from the engine's `onRegister`; an
// item's latest props live in a map its part writes in `bind` and `update` (no `context.props`);
// the parts that silence announcements are counted as they bind (no `elements`); ids come from
// `view.id`, so `activeDescendant` returns the key the field names; `createLoadMore` is
// `behaviors/loadMore.ts`. The parts are plain slot definitions: no `live`, `direct` or `keys`,
// and the field writes its text in `bind` instead of a `value` attribute, so React leaves the
// input uncontrolled (no `takeTypedText`, C10).
// What every "an input filters a collection" component shares: the listbox
// engine with virtual focus, the text that filters it, where the highlight
// goes as the list changes, arrow keys, and the field, list and option parts.
// Autocomplete adds a popup, forms and inline completion on top, and Command
// adds running commands and pages. Combobox stays apart, since it owns a
// selected value.

import { isApple } from '../behaviors/focus-and-keys/shortcut';
import type { AsyncOptionsStatus } from '../behaviors/lists/asyncOptions';
import { createLoadMore } from '../behaviors/lists/loadMore';
import { slotProps } from '../kernel/definePrimitive';
import { viewOf } from '../kernel/narrow';
import type { PrimitiveContext, SlotDefinition, Store } from '../kernel/types';
import { fuzzyFilter } from '../text/fuzzy';
import { bindFieldName, type FieldName } from './fieldName';
import type { Listbox, ListFilter } from './listboxEngine';
import { createFilteredListbox } from './listboxFilter';
import { listStep } from './listboxKeyboard';
import { keepListing, type Listing } from './listboxListing';
import { optionReads, positionAttrs, registerItem } from './listboxParts';
import { announceResults, type ListAnnouncement, matchMode } from './listboxSearch';
import type { ListData } from './listData';

// What the shared core reads from a component's state.
type AutocompleteCoreState = {
  open: boolean;
  highlighted: string | null;
  items: ListData | undefined;
  status: AsyncOptionsStatus;
  // Counts items mounting, so parts that depend on the list update.
  mounts: number;
  // The list has bound and its items have registered, so an empty list is really empty.
  settled: boolean;
  // Real focus moved into the list for a touch screen reader, instead of aria-activedescendant.
  focusInList: boolean;
  // The groups whose label is in the page, so only those are named by it.
  groupLabels: readonly string[];
  fieldName: FieldName;
  // What each item shows from the list as a whole: whether it matches.
  listing: Listing;
};

/**
 * How typing narrows the list: `"contains"` and `"startsWith"` match the text
 * itself, `"fuzzy"` matches its letters in order and ranks the best first, a
 * function returns a score or a boolean, and `false` keeps everything.
 * @experimental
 */
type SearchFilter = ListFilter | 'fuzzy';

// The engine's filter for a search filter. The fuzzy scorer is imported only
// here, so lists that never search pay nothing for it.
const engineFilter = (filter: SearchFilter): ListFilter =>
  filter === 'fuzzy' ? fuzzyFilter : filter;

/** When the first match is highlighted: always, like a command palette; while typing; or never. */
type AutoHighlight = 'always' | 'typing' | false;

// What moved the highlight, for components that report it: the core itself,
// or the reason a component gave `cause`.
type HighlightCause<Reason extends string = string> = {
  reason: Reason | 'list-navigation' | 'item-hover' | 'item-removed' | 'imperative';
  event?: Event;
};

// The props an item registers with.
type AutocompleteCoreItem = {
  value: string;
  label?: string;
  keywords?: string[];
  disabled?: boolean;
  index?: number;
  group?: string;
};

function createAutocompleteCore<
  State extends AutocompleteCoreState,
  Reason extends string = string,
>(
  context: Pick<
    PrimitiveContext<
      {
        loop?: boolean;
        onLoadMore?: () => void;
        announcement?: (change: ListAnnouncement) => string | null | undefined;
      },
      State
    >,
    'store' | 'options' | 'onConnect' | 'onOptions'
  >,
  config: {
    // The text that filters the list.
    query: () => string;
    // The items as data, or undefined for composed items.
    items: () => ListData | undefined;
    // Items shown instead while the text is empty, like recent searches.
    emptyItems: () => ListData | undefined;
    filter: () => SearchFilter;
    autoHighlight: () => AutoHighlight;
    // Moves the highlight. `cause` is null for a default the component picks, which reports nothing.
    highlight: (key: string | null, cause: HighlightCause<Reason> | null) => void;
    // The highlight typing prefers over the first match, like an inline completion's item.
    preferred?: (listbox: Listbox) => string | undefined;
    // Opens a closed list from an arrow key, highlighting its first or last item once it mounts.
    open?: (event: KeyboardEvent, edge: 'first' | 'last') => void;
    // Notifies a virtualizer which index to reveal.
    onHighlight?: (key: string | null, index: number, event?: Event) => void;
    container: () => HTMLElement | undefined;
    scrollRoot?: () => HTMLElement | undefined;
    // Whether the component settles the highlight itself once the items mount,
    // like a command page that just opened, with its own reason.
    settlesMount?: () => boolean;
  },
) {
  const { store, options } = context;
  // The count of items mounting, a field every state here has.
  const mounts: Store<{ mounts: number }> = store;
  let mountsQueued = false;
  // What changes the text next, so the highlight that follows reports it.
  let cause: HighlightCause<Reason> | null = null;
  // Text that was asked for and hasn't arrived, while `settleFor` reads the list.
  let asked: string | undefined;
  const query = () => asked ?? config.query();
  // The text held when `settleFor` ran, until the options that answer it arrive.
  let heldQuery: string | undefined;
  // Ours: each item's latest props, from its part's `bind` and `update`.
  const props = new Map<string, AutocompleteCoreItem>();
  // Ours: the status and empty parts in the page, counted as they bind.
  const bound = { status: 0, empty: 0 };

  const loadMore = createLoadMore({
    count: () => listbox.count(),
    query,
    status: () => store.get().status,
    onLoadMore: () => options().onLoadMore,
  });

  const listbox = createFilteredListbox({
    store,
    // Ours: upstream's `onDestroy` is an `onConnect` cleanup.
    onDestroy: cleanup => context.onConnect(() => cleanup),
    focus: () => (store.get().focusInList ? 'real' : 'virtual'),
    items: config.items,
    emptyItems: config.emptyItems,
    // oxlint-disable-next-line typescript/no-base-to-string -- a value keys by String(), as upstream's toKey does
    toKey: value => String(value ?? ''),
    filter: () => engineFilter(config.filter()),
    // Scores rank data items. Composed ones keep their order, since frameworks own theirs.
    rank: () => config.filter() === 'fuzzy' || typeof config.filter() === 'function',
    query,
    loop: () => options().loop ?? true,
    skipDisabled: true,
    active: () => store.get().open,
    onHighlight: config.onHighlight,
    onLastReached: loadMore.reached,
    container: config.container,
    scrollRoot: config.scrollRoot,
    onRegister() {
      refreshListing();
      if (mountsQueued) {
        return;
      }
      mountsQueued = true;
      queueMicrotask(() => {
        mountsQueued = false;
        mounts.set({ mounts: mounts.get().mounts + 1 });
      });
    },
  });
  const refreshListing = keepListing(context, listbox);

  const itemProps = (key: string) => props.get(key);

  // Where the highlight belongs after the list changed. New text highlights
  // its best match; otherwise the same item stays while it's still there,
  // like when async results arrive, and one that left goes. It writes
  // nothing, so a component can work it out in the same pass as the options
  // that carry new data.
  function settledHighlight(fresh: boolean) {
    const { highlighted, settled } = store.get();
    // Composed items aren't known until the list binds.
    if (!config.items() && !settled) {
      return highlighted;
    }
    const mode = config.autoHighlight();
    const auto = mode === 'always' || (mode === 'typing' && query() !== '');
    const kept = highlighted !== null && listbox.entries().some(entry => entry.key === highlighted);
    const best = auto ? (config.preferred?.(listbox) ?? listbox.firstEnabled() ?? null) : null;
    return fresh && auto ? best : kept ? highlighted : best;
  }

  // Puts the highlight where it belongs after the list changed.
  function settle(fresh: boolean, why: HighlightCause<Reason> | null) {
    const target = settledHighlight(fresh);
    if (target !== store.get().highlighted) {
      config.highlight(target, why);
    }
  }

  // Moves the highlight by the step a key takes (`listStep`), skipping
  // disabled items. Returns whether the key moved.
  function navigate(event: KeyboardEvent) {
    const step = listStep(event, { apple: isApple() });
    if (step === undefined || (event.altKey && event.key === 'ArrowUp')) {
      return false;
    }
    if (!store.get().open) {
      // Only a step to the next or previous item opens the list.
      if (!config.open || (step !== 1 && step !== -1)) {
        return false;
      }
      event.preventDefault();
      config.open(event, step === -1 ? 'last' : 'first');
      return true;
    }
    event.preventDefault();
    const key = listbox.stepKey(step);
    if (key !== undefined) {
      config.highlight(key, { reason: 'list-navigation', event });
    }
    return true;
  }

  // New text settles the highlight on its best match. Items mounting, data
  // arriving and the list binding keep it where it is if they can.
  let previousQuery = config.query();
  let previous = store.get();
  store.subscribe(() => {
    const state = store.get();
    const before = previous;
    previous = state;
    const query = config.query();
    if (query !== previousQuery) {
      previousQuery = query;
      const why = cause ?? { reason: 'imperative' };
      cause = null;
      settle(true, why);
    } else if (
      (state.mounts !== before.mounts && !config.settlesMount?.()) ||
      state.items !== before.items ||
      state.settled !== before.settled
    ) {
      const why: HighlightCause<Reason> | null =
        before.highlighted === null ? null : { reason: 'item-removed' };
      // Data that settled the highlight in the same pass moved it already,
      // so this only reports where it went.
      if (state.highlighted !== before.highlighted) {
        config.highlight(state.highlighted, why);
      } else {
        settle(false, why);
      }
    }
  });

  // An app that kept its text, like one that strips digits from it, was asked
  // for a highlight that fits text it never took, so it's asked again.
  // Turned on, auto highlight goes to the best match if nothing has it, once
  // the options are handed over. Turned off, it stays where it is.
  let autoMode = config.autoHighlight();
  context.onConnect(() =>
    context.onOptions(() => {
      if (heldQuery !== undefined) {
        const held = heldQuery;
        const why = cause;
        heldQuery = undefined;
        queueMicrotask(() => {
          if (config.query() === held) {
            settle(true, why);
          }
        });
      }
      const mode = config.autoHighlight();
      if (mode === autoMode) {
        return;
      }
      autoMode = mode;
      queueMicrotask(() => settle(false, { reason: 'imperative' }));
    }),
  );

  context.onConnect(() =>
    announceResults({
      store,
      query: config.query,
      count: () => listbox.count(),
      loading: () => store.get().status === 'loading',
      shown: () => store.get().open,
      silent: () => bound.status > 0,
      empty: () => bound.empty > 0,
      announcement: () => options().announcement,
    }),
  );

  return {
    listbox,
    itemProps,
    settledHighlight,
    settle,
    navigate,
    loadMore,
    matchQuery: config.query,
    matchMode: () => matchMode(config.filter()),
    // Says what changes the text next, before it changes.
    cause(reason: HighlightCause<Reason>['reason'], event?: Event) {
      cause = { reason, event };
    },
    // Settles the highlight for text a controlled query was asked to become,
    // so a controlled highlight is asked for with the text, not a render later.
    settleFor(next: string) {
      heldQuery = config.query();
      asked = next;
      try {
        settle(true, cause);
      } finally {
        asked = undefined;
      }
    },
    // The pointer highlights what it moves onto. Touch never does, since a
    // finger scrolling past isn't choosing.
    hover(key: string, event: PointerEvent) {
      if (event.pointerType === 'touch' || !store.get().open || itemProps(key)?.disabled) {
        return;
      }
      if (store.get().highlighted !== key) {
        config.highlight(key, { reason: 'item-hover', event });
      }
    },
    // Ours: an item's part hands over its latest props.
    setItemProps(key: string, next: AutocompleteCoreItem) {
      props.set(key, next);
    },
    forgetItem(key: string) {
      props.delete(key);
    },
    // Ours: a status or empty part in the page silences the announcer.
    bindSilencer(part: 'status' | 'empty') {
      bound[part]++;
      return () => {
        bound[part]--;
      };
    },
    // Whether nothing matches. Composed items register once the list binds, so until then it's not known.
    isEmpty: (state: State) => (!!config.items() || state.settled) && listbox.count() === 0,
    itemCount: () => listbox.count(),
    filterQuery: config.query,
    // The key aria-activedescendant points at, once its element is in the page.
    // Ours: the key, which the field turns into an id with `view.id('item', key)`.
    activeDescendant(state: State) {
      const { highlighted } = state;
      if (!state.open || state.focusInList || highlighted === null) {
        return;
      }
      if (!listbox.element(highlighted)?.isConnected) {
        return;
      }
      return highlighted;
    },
  };
}

type AutocompleteCore = ReturnType<typeof createAutocompleteCore>;

// What the shared parts need from a component's api: the engine, some of the
// core's functions, and the component's own.
type CoreApi<State> = {
  listbox: Listbox;
  internal: Pick<AutocompleteCore, 'itemProps' | 'hover' | 'setItemProps' | 'forgetItem'> & {
    activeDescendant: (state: State) => string | undefined;
    // The text the field shows.
    text: (state: State) => string;
    typed: (el: HTMLInputElement, event?: Event) => void;
    onCompositionEnd: (el: HTMLInputElement, event: Event) => void;
    onInputKeyDown: (event: KeyboardEvent) => void;
    press: (key: string, event?: Event) => void;
  };
};

// The text field: a combobox whose focus stays put while aria-activedescendant
// points at the highlighted option. Components add their own attributes.
function fieldPart<
  State extends AutocompleteCoreState & { fieldName: FieldName },
  Api extends CoreApi<State>,
>() {
  const text = (api: Api, state: State) => api.internal.text(state);
  // The field is an input of its own window's, maybe a frame's.
  const inputOf = (el: HTMLElement) => (el instanceof viewOf(el).HTMLInputElement ? el : null);
  return {
    role: 'combobox',
    focus: 'native',
    attrs: (state, view) => {
      const active = view.api.internal.activeDescendant(state);
      return {
        id: view.id('input'),
        autoComplete: 'off',
        autoCapitalize: 'none',
        spellCheck: 'false',
        'aria-expanded': String(state.open),
        'aria-activedescendant': active === undefined ? undefined : view.id('item', active),
      };
    },
    on: {
      input: (event, { api, el }) => {
        const input = inputOf(el);
        if (input) api.internal.typed(input, event);
      },
      // Browsers differ on whether an `input` follows the end of a composition.
      compositionend: (event, { api, el }) => {
        const input = inputOf(el);
        if (input) api.internal.onCompositionEnd(input, event);
      },
      keydown: (event, { api }) => api.internal.onInputKeyDown(event),
    },
    bind(el, { api, id, store }) {
      const offFieldName = bindFieldName(el, store, id('label'));
      // The DOM property, since an input's value attribute stops applying once someone types.
      // Only new text is written: typing stores the query before the text, and
      // a write in between would put the old text back with the caret at the end.
      const input = inputOf(el);
      if (!input) return offFieldName;
      let shown: string | undefined;
      const write = () => {
        const value = text(api, store.get());
        if (value === shown) {
          return;
        }
        shown = value;
        if (input.value !== value) {
          input.value = value;
        }
      };
      write();
      const off = store.subscribe(write);
      return () => {
        off();
        offFieldName();
      };
    },
  } satisfies SlotDefinition<State, Api>;
}

// Upstream `pressKeepsFocus`: a press on an option takes no focus, so typing goes on in the field.
// Firefox moves focus on mousedown even when pointerdown was canceled, so both are held.
const keepFocus = (event: Event) => event.preventDefault();

// An option. Nothing is selected in these lists: the highlighted option is
// the one Enter picks, so it's the selected one, as the APG's list
// autocomplete marks it.
function optionPart<State extends AutocompleteCoreState, Api extends CoreApi<State>>() {
  return {
    props: slotProps<AutocompleteCoreItem>({
      value: true,
      label: true,
      keywords: 'list',
      disabled: true,
      index: 'number',
      group: { kind: 'string', from: 'group.id' },
    }),
    role: 'option',
    focus: 'active-descendant',
    attrs: (state, view) => {
      const key = String(view.key);
      const { props, api } = view;
      const on = state.highlighted === key;
      return {
        id: view.id('item', key),
        // Real focus reaches options only after a screen reader's tap moved it into the list.
        tabIndex: state.focusInList ? -1 : undefined,
        'aria-disabled': props.disabled ? 'true' : undefined,
        'aria-selected': on ? 'true' : 'false',
        'data-highlighted': on ? '' : undefined,
        ...positionAttrs(props.index, api.listbox),
        hidden: api.listbox.matches(key, props) ? undefined : true,
        'data-disabled': props.disabled ? '' : undefined,
      };
    },
    reads: (state, { api, key, props }) => optionReads(state, String(key), props, api.listbox),
    on: {
      pointerdown: keepFocus,
      mousedown: keepFocus,
      pointermove: (event, { api, key }) => api.internal.hover(String(key), event),
    },
    press: ({ api, key }, event) => api.internal.press(String(key), event),
    bind(el, { api, key, props }) {
      const own = String(key);
      api.internal.setItemProps(own, props);
      const unregister = registerItem(el, { api, key: own, props });
      return () => {
        unregister();
        api.internal.forgetItem(own);
      };
    },
    update: (_el, { api, key, props }) => api.internal.setItemProps(String(key), props),
  } satisfies SlotDefinition<State, Api, unknown, AutocompleteCoreItem>;
}

export {
  type AutocompleteCore,
  type AutocompleteCoreItem,
  type AutocompleteCoreState,
  type AutoHighlight,
  createAutocompleteCore,
  fieldPart,
  type HighlightCause,
  optionPart,
  type SearchFilter,
};
