// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: string values (R333), so keys come from `itemKey` and no `itemToValue`, `itemToLabel` or
// `isItemEqualToValue` options. Through the seam table: our context has no `element` or `props`,
// so the component hands `element(slot)` over from its binds (a `value-icon` part counts once
// bound); `afterBind` is a `queueMicrotask` writing the `mounts` counter; `onDestroy` is an
// `onConnect` cleanup; `setValue` takes our positional write (R337). Not ported: the popup state
// (`payload`, `titled`, `described`, `modal`, `trigger`, `prepared`, `presentation`) and
// `arrowElement` (R338), and `formInternals` (form-associated custom elements, C10): the form
// element is the hidden input.
import type { AsyncOptionsStatus } from '../behaviors/lists/asyncOptions';
import { createLoadMore } from '../behaviors/lists/loadMore';
import { createChange } from '../kernel/createChange';
import type { ListHighlightDetails, PrimitiveContext, Store } from '../kernel/types';
import { dispatchChange } from '../kernel/writeValue';
import { itemKey, type Listbox, type ListFilter } from './listboxEngine';
import { createFilteredListbox } from './listboxFilter';
import { isSelectAll, optionId } from './listboxKeys';
import { type Listing, noListing } from './listboxListing';
import { isDisabled } from './listboxParts';
import { matchMode } from './listboxSearch';
import { createValueSelection, type ValueSelection } from './listboxValue';
import type { ListData } from './listData';

type ListControlOptions = {
  open?: boolean;
  defaultOpen?: boolean;
  value?: unknown;
  defaultValue?: unknown;
  query?: string;
  defaultQuery?: string;
  multiple?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  items?: ListData;
  emptyItems?: ListData;
  filter?: ListFilter | 'fuzzy';
  status?: AsyncOptionsStatus;
  loop?: boolean;
  // Method syntax, so a component's own value type fits (bivariant).
  onHighlight?(value: unknown, details: ListHighlightDetails): void;
  onLoadMore?: () => void;
};

type ListControlState = {
  open: boolean;
  mounted: boolean;
  value: unknown;
  initial: unknown;
  highlighted: string | null;
  listed: boolean;
  multiple: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  name: string | undefined;
  form: string | undefined;
  formDisabled: boolean;
  items: ListData | undefined;
  labels: number;
  icons: number;
  pageLocale: string | null;
  query: string;
  composingFrom: string | null;
  focusInList: boolean;
  status: AsyncOptionsStatus;
  mounts: number;
  settled: boolean;
  groupLabels: readonly string[];
  listing: Listing;
};

function initialListControlState(
  options: ListControlOptions,
  query: string = options.query ?? options.defaultQuery ?? '',
): ListControlState {
  const empty = () => (options.multiple ? [] : null);
  const value = options.value !== undefined ? options.value : (options.defaultValue ?? empty());
  return {
    open: options.defaultOpen ?? false,
    mounted: options.open ?? options.defaultOpen ?? false,
    value,
    initial: options.defaultValue ?? empty(),
    highlighted: null,
    listed: false,
    multiple: !!options.multiple,
    disabled: !!options.disabled,
    readOnly: !!options.readOnly,
    required: !!options.required,
    name: options.name,
    form: options.form,
    formDisabled: false,
    items: options.items,
    labels: 0,
    icons: 0,
    pageLocale: null,
    query,
    composingFrom: null,
    focusInList: false,
    status: options.status ?? 'idle',
    mounts: 0,
    settled: false,
    groupLabels: [],
    listing: noListing,
  };
}

function syncListControlState(options: ListControlOptions): Partial<ListControlState> {
  return {
    multiple: !!options.multiple,
    disabled: !!options.disabled,
    readOnly: !!options.readOnly,
    required: !!options.required,
    name: options.name,
    form: options.form,
    items: options.items,
    status: options.status ?? 'idle',
    // Like a native control's default, changing it changes what a reset returns to.
    ...(options.defaultValue === undefined ? {} : { initial: options.defaultValue }),
    ...(options.open === undefined ? {} : { open: options.open }),
    ...(options.value === undefined ? {} : { value: options.value }),
    ...(options.query === undefined ? {} : { query: options.query }),
  };
}

function createListControl<
  Options extends ListControlOptions,
  State extends ListControlState,
  ValueReason extends string,
>(
  context: PrimitiveContext<Options, State>,
  config: {
    focus: 'real' | 'virtual' | (() => 'real' | 'virtual');
    filter: () => ListFilter | undefined;
    query: () => string;
    showEmpty?: () => boolean;
    contentElement: () => HTMLElement | undefined;
    container?: () => HTMLElement | undefined;
    // Ours: the bound element of a slot, like `list` or `form-input`, from the component's binds.
    element: (slot: string) => HTMLElement | undefined;
    blocked?: (
      entry: {
        key: string;
        value: unknown;
        pinned?: boolean;
      },
      selection: ValueSelection,
    ) => boolean;
    skip?: (key: string) => boolean;
  },
) {
  const { id, store, options } = context;
  const { element } = config;
  const change = createChange(context);
  // This file's view of the store and of `change`: a component may narrow `value` (a combobox's is
  // `string | string[] | null`), and what lands here are its items' own values (R333). Method
  // syntax, as `Store`'s, so the component's `change` fits.
  const listStore: Store<ListControlState> = store;
  const changeValue: {
    run(key: 'value', value: unknown, details: { reason: string; event?: Event }): boolean;
  }['run'] = change;
  // Ours: string values (R333).
  const toKey = (value: unknown) => itemKey(value);

  const loadMore = createLoadMore({
    count: () => listbox.count(),
    query: config.query,
    status: () => store.get().status,
    onLoadMore: () => options().onLoadMore,
  });

  let mountsQueued = false;
  const listbox: Listbox = createFilteredListbox({
    store,
    // Ours: upstream's `onDestroy` is an `onConnect` cleanup.
    onDestroy: cleanup => context.onConnect(() => cleanup),
    focus: config.focus,
    items: () => store.get().items,
    emptyItems: () => options().emptyItems,
    showEmpty: config.showEmpty,
    toKey,
    filter: config.filter,
    // Ours: `'fuzzy'` (Task 9's `SearchFilter`) ranks too, as in `autocompleteCore`.
    rank: () => options().filter === 'fuzzy' || typeof options().filter === 'function',
    query: config.query,
    loop: () => options().loop ?? true,
    skipDisabled: true,
    active: () => store.get().open,
    blocked: config.blocked ? entry => config.blocked?.(entry, selection) ?? false : undefined,
    onHighlight: (key, index, event) =>
      options().onHighlight?.(
        key === null || isSelectAll(key) || config.skip?.(key)
          ? null
          : (listbox.valueOf(key) ?? null),
        { index, event },
      ),
    onLastReached: loadMore.reached,
    container: config.container ?? (() => element('list') ?? config.contentElement()),
    scrollRoot: config.contentElement,
    // Parts that depend on the list, like the empty message and groups, update once per batch of items mounting.
    onRegister() {
      if (mountsQueued) {
        return;
      }
      mountsQueued = true;
      queueMicrotask(() => {
        mountsQueued = false;
        listStore.set({ mounts: store.get().mounts + 1 });
      });
    },
  });

  const selection = createValueSelection({
    store,
    listbox,
    toKey,
    // Ours: upstream's `onDestroy` is an `onConnect` cleanup.
    onDestroy: cleanup => context.onConnect(() => cleanup),
  });

  // The element that takes part in the form. Ours: the hidden input (no `formInternals`, C10).
  const formElement = () => element('form-input');

  // Ours (R337): positional `(value, reason, event)`.
  function setValue(value: unknown, why?: ValueReason, event?: Event) {
    const reason = why ?? 'imperative';
    const state = store.get();
    if (reason !== 'reset' && (isDisabled(state) || state.readOnly)) {
      return false;
    }
    selection.stopRestoring();
    const done = changeValue('value', value, { reason, event });
    if (done && reason !== 'reset' && reason !== 'restore') {
      dispatchChange(formElement());
    }
    return done;
  }

  // Ours: a value icon counts once its part is bound.
  const hasValueIcon = () => element('value-icon') !== undefined;

  const internal = {
    options,
    listbox,
    selection,
    store,
    changeValue: setValue,
    hasValueIcon,
    loadMore,
    matchMode: () => matchMode(options().filter ?? 'contains'),
    // Whether no item matches. Composed items register once the content binds.
    isEmpty: (state: State) => (!!state.items || state.settled) && listbox.count() === 0,
    itemCount: () => listbox.count(),
    // The id aria-activedescendant points at, once that element is in the page.
    activeDescendant(state: State) {
      const { highlighted } = state;
      if (!state.open || state.focusInList || highlighted === null) {
        return undefined;
      }
      if (!listbox.element(highlighted)?.isConnected) {
        return undefined;
      }
      return optionId(id, highlighted);
    },
    formElement,
    keyOf: toKey,
    isSelected: selection.isSelected,
    labels: selection.labels,
    queueLabels: selection.queueLabels,
    serialized: selection.keys,
    // Web components read `default-value` as keys when items come later. Once
    // they arrive, a value that still names them takes their values, with no
    // change: it's still the default.
    adoptValue: (value: unknown) => listStore.set({ value }),
    setFormDisabled(formDisabled: boolean) {
      listStore.set({ formDisabled });
    },
    // The browser restores a disabled or read-only control too, as a native one.
    restore(saved: string) {
      selection.restore(saved, value => changeValue('value', value, { reason: 'restore' }));
    },
  };

  return {
    change,
    toKey,
    loadMore,
    listbox,
    selection,
    formElement,
    setValue,
    hasValueIcon,
    internal,
  };
}

function activateOption(
  listbox: Listbox,
  key: string,
  choose: (key: string, event?: Event) => void,
  event: Event,
): void {
  const el = listbox.element(key);
  // Links follow themselves, so routers and modifier keys work.
  if (el?.matches('a[href]')) {
    return el.click();
  }
  choose(key, event);
}

export {
  activateOption,
  createListControl,
  initialListControlState,
  type ListControlOptions,
  type ListControlState,
  syncListControlState,
};
