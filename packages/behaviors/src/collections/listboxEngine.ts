// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: string values (R333): data is phase 2's `ListData`, and `itemKey` lives here without
// `itemToValue`. Groups nest (R350). `typeaheadTimeout` sets the typeahead window (R349).
// `noFiltering` lives here (upstream has it in `components/listbox/listbox-root-api.ts`).
// The collection and highlight engine behind Listbox, Select, Combobox,
// Autocomplete, Command and TriggerMenu. It knows items from data or from the
// parts that registered, in order, keeps every label it has seen, finds items
// by typing, and moves the highlight with real focus or with
// `aria-activedescendant`. It works on indexes over the data, so a virtualized
// list never needs its items mounted. Filtering plugs in from listboxFilter.ts, so
// a list nobody types into, like Listbox, doesn't ship it.
import { DEV, devWarn } from '#dev';

import { watchMoveWait } from '../behaviors/focus-and-keys/moveWait';
import { prop } from '../kernel/narrow';
import { createOrder, isAfter } from '../kernel/order';
import type { Store } from '../kernel/types';
import { createTypeahead, labelOf } from '../text/typeahead';
import { moveIndex, scrollToShow } from './collection';
import type { ListData, ListItemData } from './listData';

type ListGroup = Extract<ListData[number], { type: 'group' }>;
type ListSeparator = Extract<ListData[number], { type: 'separator' }>;

/**
 * How typing narrows the list. `"contains"` keeps items whose label or keywords
 * contain the text, and `"startsWith"` those that start with it, ignoring case
 * and accents. A function decides for itself: `true` or `false`, or a score
 * above 0 that ranks the item, and 0 to hide it. `false` keeps every item, for
 * results a server already filtered.
 * @experimental
 */
type ListFilter =
  | 'contains'
  | 'startsWith'
  | false
  | ((item: ListItemData, query: string) => boolean | number);

// An item the engine can navigate, from data or from a mounted part.
type ListEntry = {
  key: string;
  value: unknown;
  label: string;
  keywords?: string[];
  disabled: boolean;
  // The key of the group it's in.
  group?: string;
  // Never filtered and never counted as a result, like a create or select-all option.
  pinned?: boolean;
};

// A string for any value: ids, form values and lookups use it. Strings pass
// through, objects use their `value` or `id`.
// Ours: no `itemToValue` (R333: string values).
function itemKey(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'object') {
    const own = prop(value, 'value') ?? prop(value, 'id');
    if (own !== undefined && own !== null && typeof own !== 'object') {
      // oxlint-disable-next-line typescript/no-base-to-string -- not an object here: a primitive key
      return String(own);
    }
  }
  // oxlint-disable-next-line typescript/no-base-to-string -- any other value keys by String(), as upstream's toKey does
  return String(value);
}

// `list[index]` for an index known to be in range; throws if it isn't.
function nth<T>(list: readonly T[], index: number): T {
  const found = list[index];
  if (found === undefined) throw new RangeError(`No entry at ${index}`);
  return found;
}

// An item as data, from a plain string or an item object.
function toListItem(entry: ListItemData | string): ListItemData {
  return typeof entry === 'string' ? { value: entry, label: entry } : entry;
}

const isGroup = (entry: ListData[number]): entry is ListGroup =>
  typeof entry === 'object' && 'type' in entry && entry.type === 'group';
const isSeparator = (entry: ListData[number]): entry is ListSeparator =>
  typeof entry === 'object' && 'type' in entry && entry.type === 'separator';

// Every item in data, in order, with the group it's in.
// Ours: groups nest (R350): a nested group's key is the path of indexes, and nested
// separators are skipped.
function flattenData(
  data: ListData,
  toKey: (value: unknown) => string,
  entries: ListEntry[] = [],
  parent?: string,
): ListEntry[] {
  for (const [index, entry] of data.entries()) {
    if (isSeparator(entry)) {
      continue;
    }
    if (isGroup(entry)) {
      flattenData(entry.items, toKey, entries, parent ? `${parent}-${index}` : `group-${index}`);
      continue;
    }
    entries.push(entryOf(toListItem(entry), toKey, parent));
  }
  return entries;
}

function entryOf(item: ListItemData, toKey: (value: unknown) => string, group?: string) {
  return {
    key: toKey(item.value),
    value: item.value,
    label: item.label,
    keywords: item.keywords,
    disabled: !!item.disabled,
    group,
  };
}

/**
 * Scrolls a child into view in its scrolling ancestor, honoring its
 * scroll-padding, without scrolling the page the way scrollIntoView would.
 * `stop` is the last ancestor to check.
 * @experimental
 */
function revealInList(el: HTMLElement, stop: HTMLElement | undefined): void {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight) {
      // A transform around the list, like a popup's scale as it opens, scales
      // the boxes and not the scroll position, so the offset is scaled back.
      // The layout size is rounded, so a size within its rounding isn't scaled.
      const box = node.getBoundingClientRect();
      const layout = node.offsetHeight;
      const scale =
        layout > 0 && box.height > 0 && Math.abs(layout - box.height) > 0.5
          ? layout / box.height
          : 1;
      const top =
        (el.getBoundingClientRect().top - box.top) * scale - node.clientTop + node.scrollTop;
      const before = Number.parseFloat(style.scrollPaddingTop) || 0;
      const after = Number.parseFloat(style.scrollPaddingBottom) || 0;
      const shown = scrollToShow(
        node.scrollTop,
        node.clientHeight,
        top,
        el.offsetHeight,
        before,
        after,
      );
      // The last option's padding asks past the end, which would write on every move.
      const scrollTop = Math.min(shown, node.scrollHeight - node.clientHeight);
      if (scrollTop !== node.scrollTop) {
        node.scrollTop = scrollTop;
      }
      return;
    }
    if (node === stop) {
      return;
    }
  }
}

/**
 * Scrolls the page to an item outside the window while the list is in use:
 * focus is in `list`, or on a field whose `aria-controls` names it. A list on
 * the page, like an inline command palette, can run past the window's edge.
 * A highlight the list picks itself, like its first item, doesn't move the page.
 * @experimental
 */
function revealInWindow(el: HTMLElement, list: HTMLElement | undefined): void {
  const doc = el.ownerDocument;
  const focused = doc.activeElement;
  const controls = focused?.getAttribute('aria-controls')?.split(/\s+/);
  const inUse =
    !!list && !!focused && (list.contains(focused) || (!!list.id && !!controls?.includes(list.id)));
  const view = doc.defaultView;
  if (!inUse || !view) {
    return;
  }
  const { top, bottom } = el.getBoundingClientRect();
  if (top < 0 || bottom > view.innerHeight) {
    el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }
}

// What a mounted item says about itself, read live, so a changed label or
// disabled state applies at once. A pinned entry, like a combobox's create
// option, is never filtered, and comes after data items.
type ItemMeta = {
  value: unknown;
  label?: string;
  keywords?: string[];
  disabled?: boolean;
  group?: string;
  pinned?: boolean;
  // Its place among all items, in a virtualized list.
  index?: number;
};

type Registered = { key: string; el: HTMLElement; meta: () => ItemMeta };

// A label the engine remembers, after its item unmounts too.
type KnownItem = {
  label: string;
  value: unknown;
  keywords?: string[];
  group?: string;
};

/**
 * What the empty part of a filtered list receives: whether it shows, and why.
 * @experimental
 */
type ListEmptyState = {
  /** Whether results are loading. */
  loading: boolean;
  /** Whether no item matches. */
  empty: boolean;
  /** The text the list is filtered by. */
  query: string;
};

/**
 * What the status part of a filtered list receives, for loading and result counts.
 * @experimental
 */
type ListStatusState = {
  /** Whether results are loading or failed. */
  status: 'idle' | 'loading' | 'error';
  /** Whether results are loading. */
  loading: boolean;
  /** How many items are visible. */
  count: number;
};

/** How a list narrows its items: by a query with listboxFilter.ts, or never with `noFiltering`. */
type ListFiltering = {
  // The data that shows for a query.
  data: (
    data: ListData,
    query: string,
    filter: ListFilter | undefined,
    options: { rank: boolean },
  ) => ListData;
  // Whether an item shows for a query.
  matches: (item: ListItemData, query: string, filter: ListFilter | undefined) => boolean;
};

/**
 * A list that never narrows: every item shows for any query.
 * Ours: upstream keeps it in `components/listbox/listbox-root-api.ts`.
 */
const noFiltering: ListFiltering = { data: data => data, matches: () => true };

type ListboxEngineConfig = {
  store: Pick<Store<{ highlighted: string | null }>, 'get' | 'set'>;
  // "real" moves DOM focus to items. "virtual" leaves it where it is, and the
  // owner points aria-activedescendant at the highlighted item. A function
  // decides per open, like real focus for a touch screen reader.
  focus: 'real' | 'virtual' | (() => 'real' | 'virtual');
  items: () => ListData | undefined;
  // Data shown instead of `items` while the query is empty, like recent searches.
  emptyItems?: () => ListData | undefined;
  // Whether `emptyItems` show now. By default, while the query is empty.
  showEmpty?: () => boolean;
  toKey: (value: unknown) => string;
  // How `filtering` narrows the list.
  filter: () => ListFilter | undefined;
  // The text to filter by. Empty shows everything.
  query: () => string;
  // Whether data items are sorted by how well they match, best first.
  rank?: () => boolean;
  loop: () => boolean;
  // Whether keys pass over disabled items, like a native select.
  skipDisabled?: boolean;
  // Whether highlighting may move focus now, like while the popup is open.
  active: () => boolean;
  // An item can't be chosen for a reason beyond its own, like a full multiple selection.
  blocked?: (entry: ListEntry) => boolean;
  // Tells a virtualizer which index to reveal.
  onHighlight?: (key: string | null, index: number, event?: Event) => void;
  // The list, which takes focus back when its focused item leaves.
  container?: () => HTMLElement | undefined;
  // Registers a cleanup for when the owner is destroyed.
  onDestroy?: (cleanup: () => void) => void;
  // The outermost element that may scroll to reveal an item, like the popup
  // content around the list, so the page never scrolls. Defaults to `container`.
  scrollRoot?: () => HTMLElement | undefined;
  // Whether highlighting scrolls the item into view. Defaults to true.
  keepInView?: () => boolean;
  // Runs when an item mounts or unmounts, like a highlighted one a virtualizer
  // just rendered, so parts that depend on the list can update.
  onRegister?: (key: string) => void;
  // Runs when the highlight reaches the last item, so the next page can load.
  onLastReached?: () => void;
  // Ours (R349): how long typed characters keep building one typeahead query, in ms.
  typeaheadTimeout?: number;
};

function createListboxEngine(config: ListboxEngineConfig, filtering: ListFiltering) {
  const { store } = config;
  const { focus } = config;
  const focusMode = typeof focus === 'function' ? focus : () => focus;
  // Mounted items by key, in document order.
  const registry = createOrder<Registered>();
  // Every label seen, kept after its item unmounts, so a chosen item's label
  // survives a list that no longer has it, like a new page of async results.
  const known = new Map<string, KnownItem>();
  const typeahead = createTypeahead(config.typeaheadTimeout);
  // Keys of entries that are never filtered, like a create option.
  const pinned = new Set<string>();
  type DataMemo = {
    data: ListData;
    flat: ListEntry[];
    byKey: Map<string, ListEntry>;
  };
  let dataMemo: DataMemo | undefined;
  let emptyMemo: DataMemo | undefined;
  let visibleMemo:
    | {
        data: ListData;
        query: string;
        filter: unknown;
        rank: boolean;
        list: ListData;
        flat: ListEntry[];
        keys?: Set<string>;
      }
    | undefined;
  let composedMemo:
    | {
        order: unknown;
        query: string;
        filter: unknown;
        version: number;
        list: ListEntry[];
      }
    | undefined;
  let labelsVersion = 0;
  // Counts items mounting and leaving, so the listing knows when to look again.
  let mountsVersion = 0;

  // A data item is disabled by its data, or by its rendered item's own prop.
  const toLiveEntry = (item: ListItemData, group?: string): ListEntry => {
    const key = config.toKey(item.value);
    const baseDisabled = !!item.disabled;
    return {
      key,
      value: item.value,
      label: item.label,
      keywords: item.keywords,
      get disabled() {
        return baseDisabled || !!registry.get(key)?.meta().disabled;
      },
      group,
    };
  };

  // Ours: groups nest (R350), as in `flattenData`.
  function flatten(items: ListData, flat: ListEntry[] = [], parent?: string) {
    for (const [index, entry] of items.entries()) {
      if (isSeparator(entry)) {
        continue;
      }
      if (isGroup(entry)) {
        flatten(entry.items, flat, parent ? `${parent}-${index}` : `group-${index}`);
        continue;
      }
      flat.push(toLiveEntry(toListItem(entry), parent));
    }
    return flat;
  }

  const memoOf = (items: ListData, memo: DataMemo | undefined): DataMemo => {
    if (memo?.data === items) {
      return memo;
    }
    const flat = flatten(items);
    const byKey = new Map<string, ListEntry>();
    for (const entry of flat) {
      byKey.set(entry.key, entry);
    }
    return {
      data: items,
      flat,
      byKey,
    };
  };

  let indexedList: ListEntry[] | undefined;
  let indexedKeys = new Map<string, number>();
  function indexOf(list: ListEntry[], key: string) {
    if (indexedList !== list) {
      indexedList = list;
      indexedKeys = new Map();
      for (const [index, { key: itemKey }] of list.entries()) {
        if (!indexedKeys.has(itemKey)) {
          indexedKeys.set(itemKey, index);
        }
      }
    }
    return indexedKeys.get(key) ?? -1;
  }

  function data() {
    const items = config.items();
    if (!items) {
      return;
    }
    dataMemo = memoOf(items, dataMemo);
    return dataMemo;
  }

  function emptySource() {
    const items = config.emptyItems?.();
    if (!items) {
      return;
    }
    emptyMemo = memoOf(items, emptyMemo);
    return emptyMemo;
  }

  // The data shown while the query is empty, when there's any. It needs `items` too.
  function emptyData() {
    if (!config.items() || !(config.showEmpty?.() ?? !config.query().trim())) {
      return;
    }
    return emptySource();
  }

  // A data item by key, among the items and the ones shown while the query is empty.
  function dataEntry(key: string) {
    return data()?.byKey.get(key) ?? emptySource()?.byKey.get(key);
  }

  // The data to render: the items that match the current query, or the ones
  // shown while it's empty.
  function visibleData() {
    const source = emptyData() ?? data();
    if (!source) {
      return;
    }
    const query = config.query();
    const filter = config.filter();
    const rank = config.rank?.() ?? false;
    if (
      visibleMemo?.data !== source.data ||
      visibleMemo.query !== query ||
      visibleMemo.filter !== filter ||
      visibleMemo.rank !== rank
    ) {
      const list = filtering.data(source.data, query, filter, { rank });
      visibleMemo = {
        data: source.data,
        query,
        filter,
        rank,
        list,
        flat: list === source.data ? source.flat : flatten(list),
      };
    }
    return visibleMemo;
  }

  // The data items that match a query, when there is one. Parts the app
  // renders for the others hide, like the ones a data list leaves out.
  function matchingKeys() {
    const visible = config.query().trim() ? visibleData() : undefined;
    if (!visible) {
      return;
    }
    visible.keys ??= new Set(visible.flat.map(({ key }) => key));
    return visible.keys;
  }

  const dataShows = (key: string, keys = matchingKeys()) =>
    !keys || keys.has(key) || !dataEntry(key);

  // Items are keyed by value, so two with one value are one item to the list:
  // arrow keys skip one, and Enter or a press can reach the other.
  function warnIfShared(key: string, el: HTMLElement) {
    const other = registry.get(key)?.el;
    if (!other || other === el || !other.isConnected) {
      return;
    }
    const slot = el.getAttribute('data-slot') ?? '';
    const component = slot.replace(/-item$/, '') || 'listbox';
    devWarn(
      'WDS-B007',
      `[behaviors] ${component}: Two items have the value "${key}". Give each item its own value, or arrow keys skip one and choosing it picks the other.`,
    );
  }

  // A mounted item's label: its own, or its text now, since parts inside it,
  // like an indicator, may hide themselves after it mounts.
  function liveLabel(key: string, registered: Registered) {
    const meta = registered.meta();
    const label = meta.label ?? labelOf(registered.el);
    // Pinned entries, like a create option, aren't items to remember.
    if (meta.pinned) {
      return label;
    }
    const previous = known.get(key);
    if (previous?.label !== label) {
      known.set(key, { ...previous, label, value: meta.value });
      labelsVersion++;
    }
    return label;
  }

  function registeredEntry(key: string, registered: Registered): ListEntry {
    const meta = registered.meta();
    return {
      key,
      value: meta.value,
      label: liveLabel(key, registered),
      keywords: meta.keywords,
      // Read live, since the list is cached while an item's props change.
      get disabled() {
        return !!registered.meta().disabled;
      },
      group: meta.group,
      pinned: meta.pinned,
    };
  }

  // Items that asked whether they match, with the props they asked with. An
  // item asks as it renders, before it mounts, so the listing has its entry
  // even before then.
  const asked = new Map<string, ItemMeta>();
  // Items placed by `index` (virtualized), whose listing carries the list size.
  const indexed = new Set<string>();
  // Items that last rendered hidden, like one asked before its text was read.
  const hid = new Set<string>();

  // Whether an item shows for the current query.
  const shows = (key: string, meta: ItemMeta) =>
    data() ? dataShows(key) : composedMatches(key, meta);

  function matches(key: string, meta: ItemMeta): boolean {
    asked.set(key, meta);
    if (meta.index !== undefined) {
      indexed.add(key);
    } else if (indexed.size) {
      indexed.delete(key);
    }
    const shown = shows(key, meta);
    if (!shown) {
      hid.add(key);
    } else if (hid.size) {
      hid.delete(key);
    }
    return shown;
  }

  // Whether a composed item matches the query. Its label comes from its props
  // or from its text when it last rendered.
  function composedMatches(key: string, meta: ItemMeta) {
    const registered = registry.get(key);
    // An item that unmounted before its text was read, like one React's
    // StrictMode binds twice, is known by "" alone, so its value stands in.
    const label =
      meta.label ??
      (registered
        ? liveLabel(key, registered)
        : known.get(key)?.label || (typeof meta.value === 'string' ? meta.value : ''));
    // Ours: string values (R333): the filter sees the item's key as its value.
    return filtering.matches(
      { value: config.toKey(meta.value), label, keywords: meta.keywords },
      config.query(),
      config.filter(),
    );
  }

  // Data items that match, with pinned entries that are in the page where
  // they sit: before the items, like a select-all option, or after them, like
  // a create option.
  function dataEntries(flat: ListEntry[]) {
    if (!pinned.size) {
      return flat;
    }
    const first = flat[0] ? registry.get(flat[0].key)?.el : undefined;
    const before: ListEntry[] = [];
    const after: ListEntry[] = [];
    for (const key of pinned) {
      const registered = registry.get(key);
      if (!registered?.el.isConnected) {
        continue;
      }
      const precedes = !!first?.isConnected && isAfter(registered.el, first);
      (precedes ? before : after).push(registeredEntry(key, registered));
    }
    return before.length || after.length ? [...before, ...flat, ...after] : flat;
  }

  // An entry's index among the data's rows, which is what a virtualizer
  // renders. Pinned entries, like a select-all option, have no row.
  function rowOf(list: ListEntry[], index: number) {
    if (index === -1 || !pinned.size || !visibleData()) {
      return index;
    }
    if (list[index]?.pinned) {
      return -1;
    }
    let before = 0;
    while (list[before]?.pinned) {
      before++;
    }
    return index - before;
  }

  // Mounted items that match, cached until the items, the query or a label change.
  function composedEntries() {
    const list = registry.list();
    const query = config.query();
    const filter = config.filter();
    if (
      composedMemo?.order === list &&
      composedMemo.query === query &&
      composedMemo.filter === filter &&
      composedMemo.version === labelsVersion
    ) {
      return composedMemo.list;
    }
    const activeFilter = filter !== false && filter !== undefined && !!query.trim();
    const result: ListEntry[] = [];
    for (const registered of list) {
      const entry = registeredEntry(registered.key, registered);
      if (
        !activeFilter ||
        entry.pinned ||
        filtering.matches(
          // Ours: string values (R333), as in `composedMatches`.
          { value: config.toKey(entry.value), label: entry.label, keywords: entry.keywords },
          query,
          filter,
        )
      ) {
        result.push(entry);
      }
    }
    composedMemo = {
      order: list,
      query,
      filter,
      version: labelsVersion,
      list: result,
    };
    return result;
  }

  // The items a user can move through, in order: data items that match, or
  // mounted items that match.
  function entries(): ListEntry[] {
    const visible = visibleData();
    if (visible) {
      return dataEntries(visible.flat);
    }
    return composedEntries();
  }

  const disabled = (entry: ListEntry) => entry.disabled || !!config.blocked?.(entry);

  // An item by key: from data, a mounted item, or one whose label was remembered,
  // like a chosen item that left the list.
  function find(key: string | null): ListEntry | undefined {
    if (key === null) {
      return undefined;
    }
    const fromData = dataEntry(key);
    if (fromData) {
      return fromData;
    }
    const registered = registry.get(key);
    if (registered) {
      return registeredEntry(key, registered);
    }
    const remembered = known.get(key);
    if (remembered) {
      return {
        key,
        value: remembered.value,
        label: remembered.label,
        disabled: false,
      };
    }
    return undefined;
  }

  let frame = 0;

  // Focuses a mounted item, or only scrolls it into view with virtual focus.
  // A list that new text or data just changed renders after this pass, so its
  // item scrolls a frame later, from where it sits in the new list.
  function reveal(el: HTMLElement, focus: boolean, rerendering = false) {
    if (focusMode() === 'real' && focus && config.active()) {
      el.focus({ preventScroll: true });
    }
    if (config.keepInView?.() === false) {
      return;
    }
    if (rerendering && typeof requestAnimationFrame === 'function') {
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          const key = store.get().highlighted;
          const current = key === null ? undefined : registry.get(key)?.el;
          if (current?.isConnected) {
            reveal(current, false);
          }
        });
      }
      return;
    }
    revealInList(el, (config.scrollRoot ?? config.container)?.());
    revealInWindow(el, config.container?.());
  }

  // The highlight last scrolled into view, so one that mounts highlighted, like
  // a default value's, scrolls into view once, and not again each time a
  // virtualized list mounts it.
  let shown: string | null = null;
  // The text and data the list held when its first item mounted, then at
  // each highlight it scrolled to.
  let listedQuery: string | undefined;
  let listedItems: unknown;

  function highlight(
    key: string | null,
    { focus = true, event }: { focus?: boolean; event?: Event } = {},
  ): void {
    store.set({ highlighted: key });
    if (config.onHighlight || config.onLastReached) {
      const list = entries();
      const index = key === null ? -1 : indexOf(list, key);
      config.onHighlight?.(key, rowOf(list, index), event);
      if (config.onLastReached && index !== -1) {
        // Skipped items at the end can't be reached, so the last one left counts.
        let last = list.length - 1;
        if (config.skipDisabled) {
          while (last > 0 && list[last]?.disabled) {
            last--;
          }
        }
        if (index === last) {
          config.onLastReached();
        }
      }
    }
    if (key === null) {
      return;
    }
    const el = registry.get(key)?.el;
    if (el?.isConnected) {
      shown = key;
      const query = config.query();
      const items = config.items();
      const rerendering = query !== listedQuery || items !== listedItems;
      listedQuery = query;
      listedItems = items;
      reveal(el, focus, rerendering);
    }
  }

  // The key a step from the highlight lands on, or the first or last item's,
  // without moving there. Undefined for an empty list, or one where every
  // item is disabled while it skips them.
  function stepKey(
    step: number | 'first' | 'last',
    // A page stops at the ends, as the APG asks, though the arrows wrap.
    { loop = config.loop() && Math.abs(Number(step)) === 1 }: { loop?: boolean } = {},
  ): string | null | undefined {
    const all = entries();
    const count = all.length;
    // Ours: indexed reads are checked (`noUncheckedIndexedAccess`); every index here is in range.
    const at = (index: number) => nth(all, index);
    if (!count) {
      return undefined;
    }
    const current = store.get().highlighted;
    if (!config.skipDisabled) {
      const index = current === null ? -1 : indexOf(all, current);
      if (index !== -1 || typeof step !== 'number') {
        return at(moveIndex(index, step, count, loop)).key;
      }
      return at(step > 0 ? 0 : count - 1).key;
    }
    if (step === 'first') {
      for (let index = 0; index < count; index++) {
        if (!at(index).disabled) {
          return at(index).key;
        }
      }
      return undefined;
    }
    if (step === 'last') {
      for (let index = count - 1; index >= 0; index--) {
        if (!at(index).disabled) {
          return at(index).key;
        }
      }
      return undefined;
    }
    const currentIndex = current === null ? -1 : indexOf(all, current);
    if (currentIndex === -1) {
      if (step > 0) {
        for (let index = 0; index < count; index++) {
          if (!at(index).disabled) {
            return at(index).key;
          }
        }
      } else {
        for (let index = count - 1; index >= 0; index--) {
          if (!at(index).disabled) {
            return at(index).key;
          }
        }
      }
      return undefined;
    }
    if (step === 1) {
      for (let index = currentIndex + 1; index < count; index++) {
        if (!at(index).disabled) {
          return at(index).key;
        }
      }
      if (loop) {
        for (let index = 0; index <= currentIndex; index++) {
          if (!at(index).disabled) {
            return at(index).key;
          }
        }
        return undefined;
      }
      if (!at(currentIndex).disabled) {
        return at(currentIndex).key;
      }
      for (let index = 0; index < currentIndex; index++) {
        if (!at(index).disabled) {
          return at(currentIndex).key;
        }
      }
      return undefined;
    }
    if (step === -1) {
      for (let index = currentIndex - 1; index >= 0; index--) {
        if (!at(index).disabled) {
          return at(index).key;
        }
      }
      if (loop) {
        for (let index = count - 1; index >= currentIndex; index--) {
          if (!at(index).disabled) {
            return at(index).key;
          }
        }
        return undefined;
      }
      if (!at(currentIndex).disabled) {
        return at(currentIndex).key;
      }
      for (let index = currentIndex + 1; index < count; index++) {
        if (!at(index).disabled) {
          return at(currentIndex).key;
        }
      }
      return undefined;
    }
    const list: ListEntry[] = [];
    let index = -1;
    let before = 0;
    for (let i = 0; i < count; i++) {
      if (!at(i).disabled) {
        if (i === currentIndex) {
          index = list.length;
        } else if (i < currentIndex) {
          before++;
        }
        list.push(at(i));
      }
    }
    if (!list.length) {
      return undefined;
    }
    if (index !== -1) {
      return nth(list, moveIndex(index, step, list.length, loop)).key;
    }
    // From a skipped item, like one a press focused, a step counts from where it sits.
    if (!loop && before === (step > 0 ? list.length : 0)) {
      return at(currentIndex).key;
    }
    return nth(list, moveIndex(step > 0 ? before - 1 : before, step, list.length, loop)).key;
  }

  function move(step: number | 'first' | 'last', event?: Event): void {
    const key = stepKey(step);
    if (key !== undefined) {
      highlight(key, { event });
    }
  }

  // The next enabled item whose label starts with what the user typed, after `from`.
  function search(char: string, from: string | null): ListEntry | undefined {
    const list = entries().filter(entry => !entry.pinned);
    const found = typeahead(
      char,
      list.map(entry => (disabled(entry) ? '' : entry.label)),
      list.findIndex(entry => entry.key === from),
    );
    return found === -1 ? undefined : list[found];
  }

  // Whether focus fell to the page, like when its item left or moved.
  function focusLost(el: HTMLElement) {
    const doc = el.ownerDocument;
    return !doc.activeElement || doc.activeElement === doc.body;
  }

  // Items an app reorders move without mounting again, and the highlighted
  // item, which lost focus on the way, takes it back. The registry drops its
  // order itself. Watched from the moment items are in the page, since data
  // lists never read the registry's order.
  let moves: MutationObserver | undefined;
  let observedParents: WeakSet<Node> | undefined;

  function observeParent(parent: Node) {
    if (typeof MutationObserver === 'undefined') {
      return;
    }
    if (!moves) {
      moves = new MutationObserver(moved);
    }
    if (!observedParents) {
      observedParents = new WeakSet();
    }
    if (!observedParents.has(parent)) {
      observedParents.add(parent);
      moves.observe(parent, { childList: true });
    }
  }

  function moved() {
    const key = store.get().highlighted;
    const el = key === null ? undefined : registry.get(key)?.el;
    if (el?.isConnected && focusLost(el)) {
      reveal(el, true);
    }
  }

  let pendingMounts: Registered[] | undefined;
  let pendingLeaves: [string, HTMLElement][] | undefined;

  function flushMounts() {
    const batch = pendingMounts;
    pendingMounts = undefined;
    if (!batch) {
      return;
    }
    for (const entry of batch) {
      if (registry.get(entry.key) !== entry || !entry.el.isConnected) {
        continue;
      }
      liveLabel(entry.key, entry);
      if (store.get().highlighted === entry.key && shown !== entry.key) {
        shown = entry.key;
        reveal(entry.el, false);
      }
      // Watched once it's in the page: Vue registers items before it inserts them.
      if (entry.el.parentNode) {
        observeParent(entry.el.parentNode);
      }
    }
  }

  function flushLeaves() {
    const batch = pendingLeaves;
    pendingLeaves = undefined;
    if (!batch) {
      return;
    }
    for (const [key, el] of batch) {
      left(key, el);
    }
  }

  let unwatchReturn: (() => void) | undefined;
  let destroyed = false;
  config.onDestroy?.(() => {
    destroyed = true;
    unwatchReturn?.();
  });

  // A highlighted item that mounts late, like in a virtualized list, takes focus.
  function focusWhenMounted(key: string, el: HTMLElement) {
    const shouldFocus = () => store.get().highlighted === key && config.active();
    if (focusMode() !== 'real' || !shouldFocus() || el.ownerDocument.activeElement === el) {
      return;
    }
    queueMicrotask(() => {
      if (shouldFocus() && el.isConnected) {
        unwatchReturn?.();
        reveal(el, true);
      }
    });
  }

  function register(key: string, el: HTMLElement, meta: () => ItemMeta): () => void {
    mountsVersion++;
    if (DEV) {
      warnIfShared(key, el);
    }
    if (listedQuery === undefined) {
      listedQuery = config.query();
      listedItems = config.items();
    }
    const entry = { key, el, meta };
    const remove = registry.add(entry);
    const current = meta();
    if (current.index !== undefined) {
      indexed.add(key);
    }
    if (current.pinned) {
      pinned.add(key);
    } else {
      // A label the item gives itself is known at once.
      const previous = known.get(key);
      if (current.label !== undefined && previous?.label !== current.label) {
        labelsVersion++;
      }
      known.set(key, {
        ...previous,
        label: current.label ?? previous?.label ?? '',
        value: current.value,
        keywords: current.keywords,
        group: current.group,
      });
    }
    // The text is read once the item's own parts have bound, like an indicator that hides itself.
    if (!pendingMounts) {
      pendingMounts = [entry];
      queueMicrotask(flushMounts);
    } else {
      pendingMounts.push(entry);
    }
    config.onRegister?.(key);
    focusWhenMounted(key, el);
    return () => {
      if (registry.get(key) !== entry) {
        return;
      }
      remove();
      mountsVersion++;
      pinned.delete(key);
      if (!registry.size()) {
        moves?.disconnect();
        observedParents = undefined;
      }
      config.onRegister?.(key);
      if (!pendingLeaves) {
        pendingLeaves = [[key, el]];
        queueMicrotask(flushLeaves);
      } else {
        pendingLeaves.push([key, el]);
      }
    };
  }

  // An item that left the list for good, like one its new items dropped while
  // open, takes the highlight with it. Focus that went with it returns to the
  // list, so the keys keep working and the list stays open. An item still in
  // the data only scrolled out of a virtualized list, and stays highlighted.
  function left(key: string, el: HTMLElement) {
    if (destroyed || registry.get(key) || store.get().highlighted !== key) {
      return;
    }
    const lost = focusMode() === 'real' && config.active() && focusLost(el);
    if (dataEntry(key)) {
      if (lost) {
        awaitReturn(key, el);
      }
      return;
    }
    store.set({ highlighted: null });
    config.onHighlight?.(null, -1);
    if (lost) {
      config.container?.()?.focus({ preventScroll: true });
    }
  }

  // A row scrolled out with focus, which drops to the page, takes it back when
  // it renders again only until the person presses, types or focuses elsewhere.
  function awaitReturn(key: string, el: HTMLElement) {
    unwatchReturn?.();
    unwatchReturn = watchMoveWait(el, () => {
      unwatchReturn = undefined;
      if (store.get().highlighted === key) {
        store.set({ highlighted: null });
        config.onHighlight?.(null, -1);
      }
    });
  }

  return {
    entries,
    visibleData,
    // Every data item, whatever the query. Undefined for composed items.
    dataItems: (): ListEntry[] | undefined => data()?.flat,
    find,
    disabled,
    // Whether an item is disabled by itself, which keys and the pointer pass
    // over. A `blocked` item can't be chosen but stays reachable.
    isItemDisabled: (key: string) => !!find(key)?.disabled,
    highlight,
    move,
    stepKey,
    // The first item that can be chosen, for highlighting the best match.
    firstEnabled: (): string | undefined =>
      entries().find(entry => !entry.pinned && !disabled(entry))?.key,
    search,
    register,
    typing: (): boolean => typeahead.active(),
    resetTyping: (): void => typeahead.reset(),
    // The label of an item, from data, a mounted item, or one that was mounted before.
    labelOf(key: string): string | undefined {
      const fromData = dataEntry(key);
      if (fromData) {
        return fromData.label;
      }
      const registered = registry.get(key);
      if (registered) {
        return liveLabel(key, registered);
      }
      return known.get(key)?.label;
    },
    valueOf(key: string): unknown {
      const fromData = dataEntry(key);
      if (fromData) {
        return fromData.value;
      }
      return registry.get(key)?.meta().value ?? known.get(key)?.value;
    },
    matches,
    // What each item shows from the list as a whole: "-" while hidden, the
    // list's size when placed by `index`, then `more` (like "s" when selected).
    // Empty entries are omitted so unchanged items stay absent.
    listing(
      more?: (key: string, value: unknown) => string,
      selectedKeys?: readonly string[],
      previous?: Readonly<Record<string, string>>,
    ): Readonly<Record<string, string>> {
      // Without a query every item shows. With one, the list already filtered
      // the items in the page for the highlight, so only items that aren't,
      // like one that rendered and hasn't mounted, need checking.
      const keys = data() ? matchingKeys() : undefined;
      const filtering = !!keys || (!data() && !!config.query().trim());
      if (!filtering && (!more || selectedKeys !== undefined)) {
        if (!indexed.size && (!selectedKeys || !selectedKeys.length)) {
          return emptyListing;
        }
        const listing: Record<string, string> = {};
        if (indexed.size) {
          const size = String(entries().length);
          const selected = selectedKeys?.length ? new Set(selectedKeys) : undefined;
          for (const key of indexed) {
            const meta = asked.get(key) ?? registry.get(key)?.meta();
            if (meta?.index !== undefined) {
              listing[key] = selected?.has(key) ? `${size}s` : size;
            } else {
              indexed.delete(key);
            }
          }
        }
        if (selectedKeys) {
          for (const key of selectedKeys) {
            if (typeof listing[key] !== 'string') {
              listing[key] = 's';
            }
          }
        }
        return listing;
      }
      const listing: Record<string, string> = {};
      const seen = new Set<string>();
      let size: number | undefined;
      const shown =
        filtering && !keys ? new Set(composedEntries().map(entry => entry.key)) : undefined;
      // `latest` says `item` holds the props the item last rendered with, so
      // its registration needn't be asked for them again.
      const add = (key: string, item: ItemMeta, latest: boolean) => {
        if (seen.has(key)) {
          return;
        }
        seen.add(key);
        const registered = registry.get(key);
        const meta = latest ? item : (registered?.meta() ?? item);
        const matched = keys
          ? dataShows(key, keys)
          : !shown || shown.has(key) || (!registered?.el.isConnected && composedMatches(key, meta));
        let entry = matched ? '' : '-';
        if (meta.index !== undefined) {
          size ??= entries().length;
          entry += size;
        }
        if (more) {
          entry += more(key, meta.value);
        }
        // An item that rendered hidden and matches now, with no entry to
        // drop, hears through an empty one.
        if (entry || (hid.size && hid.delete(key) && typeof previous?.[key] !== 'string')) {
          listing[key] = entry;
        }
      };
      for (const [key, item] of asked) {
        add(key, item, true);
      }
      for (const [key, item] of known) {
        add(key, item, false);
      }
      const items = data()?.flat;
      if (items) {
        for (const entry of items) {
          add(entry.key, entry, false);
        }
      }
      const emptyItems = emptySource()?.flat;
      if (emptyItems) {
        for (const entry of emptyItems) {
          add(entry.key, entry, false);
        }
      }
      return listing;
    },
    // Everything the listing depends on besides a component's own state, like
    // the selected value. The listing changes only when one of these does. A
    // data list's entries don't depend on which items are mounted or on their
    // labels, only on its pinned items, which count toward its size. So rows
    // scrolling into a virtualized list don't make it list every item again.
    listingInputs: (): readonly unknown[] => [
      config.items() ? pinned.size : mountsVersion,
      config.items() ? 0 : labelsVersion,
      config.query(),
      config.filter(),
      config.items(),
      config.emptyItems?.(),
      config.showEmpty?.(),
      config.rank?.(),
    ],
    // The keys of the items that match and can be chosen, in one group or in
    // all, leaving out pinned entries. For selecting all of them at once.
    selectable(group?: string): string[] {
      const keys: string[] = [];
      for (const entry of entries()) {
        // Its own disabled state, not a full selection, which choosing all would exceed anyway.
        if (entry.pinned || entry.disabled) {
          continue;
        }
        if (
          group !== undefined &&
          (registry.get(entry.key)?.meta().group ?? entry.group) !== group
        ) {
          continue;
        }
        keys.push(entry.key);
      }
      return keys;
    },
    // How many items match, leaving out pinned entries like a create option.
    count(): number {
      let count = 0;
      for (const entry of entries()) {
        if (!entry.pinned) {
          count++;
        }
      }
      return count;
    },
    // Whether any item of a composed group matches.
    groupMatches(group: string): boolean {
      if (data() || !config.query().trim()) {
        return true;
      }
      return registry
        .list()
        .some(
          registered =>
            registered.meta().group === group && composedMatches(registered.key, registered.meta()),
        );
    },
    element: (key: string): HTMLElement | undefined => registry.get(key)?.el,
    // Counts every label change, so a part showing a label can re-render.
    labelsVersion: (): number => labelsVersion,
    // Remembers a label, like the one an item had when it was chosen.
    remember(key: string, label: string, value: unknown, keywords?: string[]): void {
      const current = known.get(key);
      const words = current?.keywords;
      const sameText =
        current?.label === label &&
        (!keywords ||
          (words?.length === keywords.length &&
            keywords.every((word, index) => word === words[index])));
      // A new value under the same key and text, like an object made again, still replaces the old one.
      if (current && sameText) {
        if (current.value !== value) {
          known.set(key, { ...current, value });
        }
        return;
      }
      known.set(key, {
        ...current,
        label,
        value,
        ...(keywords && { keywords }),
      });
      labelsVersion++;
    },
  };
}

const emptyListing: Record<string, string> = Object.freeze({});

type Listbox = ReturnType<typeof createListboxEngine>;

// An item a controller can highlight: enabled, and shown for the query.
const highlightable = (listbox: Listbox, key: string): ListEntry | undefined =>
  listbox.entries().find(entry => entry.key === key && !entry.pinned && !listbox.disabled(entry));

// A controller's highlight: onto an item it can highlight, or off with null.
// Returns whether it moved.
function highlightFromCode(listbox: Listbox, key: string | null, current: string | null): boolean {
  if (key === current || (key !== null && !highlightable(listbox, key))) {
    return false;
  }
  listbox.highlight(key);
  return true;
}

// The highlighted item's value for a controller. Null for an action like
// Create or Select All.
function highlightedValue(listbox: Listbox, key: string | null): unknown {
  const entry = listbox.find(key);
  return entry && !entry.pinned ? (entry.value ?? null) : null;
}

export {
  createListboxEngine,
  flattenData,
  highlightable,
  highlightedValue,
  highlightFromCode,
  type ItemMeta,
  isGroup,
  isSeparator,
  itemKey,
  type Listbox,
  type ListboxEngineConfig,
  type ListEmptyState,
  type ListEntry,
  type ListFilter,
  type ListFiltering,
  type ListGroup,
  type ListSeparator,
  type ListStatusState,
  noFiltering,
  revealInList,
  revealInWindow,
  toListItem,
};
