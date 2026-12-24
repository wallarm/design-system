// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: string values (R333), so no `options` (`itemToValue`, `itemToLabel`, `isItemEqualToValue`)
// and the keys memo compares values only; `sameValue` is a local shallow compare; the
// `deriveFromOptions` pass is `shapedForMultiple`, which a primitive's `sync` calls.
// The selected value of a listbox, shared by Select and Combobox: which items
// it holds, their labels, toggling one, and the keys it submits as. A value is
// one item's value or `null`, or a list with `multiple`, and values may be
// objects: keys are their strings, from `itemKey`.
import type { Store } from '../kernel/types';
import type { Listbox } from './listboxEngine';

const listFormats = new Map<string, Intl.ListFormat>();

// Ours (`kernel/store` `sameValue`): the same value, or lists with the same items.
function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
    return false;
  }
  return a.every((item, index) => Object.is(item, b[index]));
}

/**
 * Labels as one text. Without `maxLabels`, joined with commas. With it, the first
 * `maxLabels` and a count of the rest, joined the way `locale` joins a list, or
 * in English with the default count: "Apple, Banana, and 2 more".
 */
function formatLabels(
  labels: readonly string[],
  {
    maxLabels,
    getMoreLabel,
  }: { maxLabels?: number; getMoreLabel?: (count: number) => string } = {},
  locale = 'en-US',
): string {
  if (maxLabels === undefined) {
    return labels.join(', ');
  }
  const shown =
    labels.length > maxLabels
      ? [
          ...labels.slice(0, maxLabels),
          (getMoreLabel ?? (count => `${count} more`))(labels.length - maxLabels),
        ]
      : labels;
  if (typeof Intl.ListFormat !== 'function') {
    return shown.join(', ');
  }
  // The default count is English, so its list joins in English too.
  const joined = getMoreLabel ? locale : 'en-US';
  let format = listFormats.get(joined);
  if (!format) {
    format = new Intl.ListFormat(joined, { type: 'conjunction' });
    listFormats.set(joined, format);
  }
  return format.format(shown);
}

// One value, nothing, or a list, as a list.
function listOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : value === null || value === undefined ? [] : [value];
}

// Whether a memo made from one value holds `value`: the same single value, or
// a list with the same items.
const holds = (memo: { value: unknown; values: readonly unknown[] }, value: unknown) =>
  Array.isArray(value) ? sameValue(memo.values, value) : memo.value === value;

type ValueState = { value: unknown; initial: unknown; multiple: boolean };

// Ours (upstream's `deriveFromOptions` pass): a list that starts or stops holding
// several values keeps what was chosen, in its new shape, unless the value is
// controlled. A primitive's `sync` spreads it over its synced keys.
function shapedForMultiple(
  synced: { multiple?: boolean },
  state: ValueState,
  next: { value?: unknown },
): Partial<ValueState> | undefined {
  if (synced.multiple === undefined || synced.multiple === state.multiple) {
    return undefined;
  }
  const shaped = (value: unknown) =>
    synced.multiple ? listOf(value) : Array.isArray(value) ? (value[0] ?? null) : value;
  return {
    initial: shaped(state.initial),
    ...(next.value === undefined && { value: shaped(state.value) }),
  };
}

function createValueSelection(config: {
  store: Store<ValueState & { labels: number }>;
  listbox: Listbox;
  toKey: (value: unknown) => string;
  onDestroy: (cleanup: () => void) => void;
}) {
  const { store, listbox, toKey, onDestroy } = config;
  // The keys of the last value read, so items asking whether they're selected
  // share one lookup instead of mapping the value each. The memo keeps its own
  // copy and compares items too, so a list changed in place reads the new keys.
  let keysMemo:
    | {
        value: unknown;
        values: unknown[];
        keys: string[];
        set: Set<string>;
        restoring: Restoring | undefined;
      }
    | undefined;
  let labelsQueued = false;
  let learned = false;
  let lastLabels: string[] = [];
  // A restored value's slots still waiting for their items, which submit their saved keys meanwhile.
  let restoring: Restoring | undefined;
  let stopWaiting: (() => void) | undefined;
  let filling = false;
  onDestroy(stopRestoring);

  function memoFor(value: unknown) {
    const waiting = restoring?.value === value ? restoring : undefined;
    const memo = keysMemo?.restoring === waiting ? keysMemo : undefined;
    if (memo && memo.value === value) {
      return memo;
    }
    // Ours: no `itemToValue` to compare (R333).
    if (memo && holds(memo, value)) {
      memo.value = value;
      return memo;
    }
    const values = [...listOf(value)];
    const keys = values.map((item, index) => waiting?.keys.get(index) ?? toKey(item));
    keysMemo = { value, values, keys, set: new Set(keys), restoring: waiting };
    return keysMemo;
  }

  function stopRestoring() {
    stopWaiting?.();
    stopWaiting = restoring = undefined;
  }

  // Items that arrive take their slots with no change: the value still names the same keys.
  function fillArrived() {
    const current = restoring;
    if (!current) {
      return;
    }
    if (store.get().value !== current.value) {
      return stopRestoring();
    }
    const values = [...listOf(current.value)];
    const keys = new Map(current.keys);
    for (const [index, key] of current.keys) {
      const value = listbox.valueOf(key);
      if (value === undefined) {
        continue;
      }
      values[index] = value;
      keys.delete(index);
    }
    if (keys.size === current.keys.size) {
      return;
    }
    const value = Array.isArray(current.value) ? values : values[0];
    if (keys.size) {
      restoring = { value, keys };
    } else {
      stopRestoring();
    }
    filling = true;
    try {
      store.set({ value });
    } finally {
      filling = false;
    }
  }

  const values = () => memoFor(store.get().value).values;
  const keys = () => memoFor(store.get().value).keys;

  // Whether an item is selected, by key. Ours: no `isItemEqualToValue` (R333).
  function isSelected(key: string, _itemValue?: unknown) {
    return memoFor(store.get().value).set.has(key);
  }

  // The text a value shows: from its item, or the value itself.
  function labelOf(value: unknown) {
    const label = listbox.labelOf(toKey(value));
    if (label !== undefined) {
      return label;
    }
    return typeof value === 'string' ? value : toKey(value);
  }

  // A label learned from an item that's selected shows in the value. Batched,
  // since a long list registers all at once.
  function queueLabels() {
    if (labelsQueued) {
      return;
    }
    labelsQueued = true;
    queueMicrotask(() => {
      labelsQueued = false;
      store.set({ labels: listbox.labelsVersion() });
    });
  }

  // The keys of the value whose items never mounted, so no label is known.
  const unlabeled = () => keys().filter(key => listbox.labelOf(key) === undefined);

  return {
    values,
    keys,
    // The keys of a value, for attributes that render from a state snapshot.
    keysOf: (value: unknown): string[] => memoFor(value).keys,
    isSelected,
    labelOf,
    // Each value's label, the same list while nothing changed, so a part that reads it doesn't re-render.
    labels: (): string[] => {
      const next = values().map(labelOf);
      if (
        next.length !== lastLabels.length ||
        next.some((label, index) => label !== lastLabels[index])
      ) {
        lastLabels = next;
      }
      return lastLabels;
    },
    queueLabels,
    // Learns the labels of values whose items aren't mounted, like on the
    // server or in a closed list, from the items among an adapter's children,
    // so a label that changes while closed still shows.
    learn(find: (keys: ReadonlySet<string>) => readonly { value: unknown; label: string }[]) {
      const unmounted = new Set(keys().filter(key => !listbox.element(key)));
      if (!unmounted.size) {
        return false;
      }
      const version = listbox.labelsVersion();
      for (const { value, label } of find(unmounted)) {
        listbox.remember(toKey(value), label, value);
      }
      const changed = listbox.labelsVersion() !== version;
      if (changed && learned) {
        queueLabels();
      }
      learned = true;
      return changed;
    },
    // Whether a closed list must mount its items hidden for the value: for a
    // label only its item knows, or for a value icon in the page, which copies
    // its item's icon. Not for a label the root found among its children.
    needsItems: (hasValueIcon: boolean): boolean =>
      unlabeled().length > 0 || (hasValueIcon && keys().length > 0),
    // The value with an item added, or removed when it's there, for `multiple`.
    toggled(key: string, itemValue: unknown): unknown[] {
      if (!isSelected(key, itemValue)) {
        return [...values(), itemValue];
      }
      return values().filter(value => toKey(value) !== key);
    },
    // The value without one item's key, for removing a chip.
    without: (key: string): unknown[] => values().filter(value => toKey(value) !== key),
    // What selecting nothing is: `null`, or an empty list with `multiple`.
    empty: (): unknown[] | null => (store.get().multiple ? [] : null),
    // Sets the value a browser restored, from the keys it saved, through
    // `write`. Keys whose items haven't arrived hold their place until they
    // do, unless something sets the value first.
    restore(saved: string, write: (value: unknown) => void): void {
      stopRestoring();
      // A browser's autofill restores a plain value, like "5", not the saved keys.
      let keys: string[] = [];
      try {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          keys = parsed.filter((key): key is string => typeof key === 'string');
        }
      } catch {
        // Not JSON: no keys to restore.
      }
      const { multiple } = store.get();
      if (!multiple) {
        keys = keys.slice(0, 1);
      }
      const waiting = new Map<number, string>();
      const found = keys.map((key, index) => {
        const value = listbox.valueOf(key);
        if (value === undefined) {
          waiting.set(index, key);
        }
        return value ?? key;
      });
      const value = multiple ? found : (found[0] ?? null);
      if (!waiting.size) {
        return write(value);
      }
      const request = { value, keys: waiting };
      restoring = request;
      write(value);
      // A callback may have canceled the restore, or set a value of its own.
      if (restoring !== request) {
        return;
      }
      const held = store.get().value;
      if (!sameValue(held, value)) {
        return stopRestoring();
      }
      restoring = { value: held, keys: waiting };
      stopWaiting = store.subscribe(fillArrived);
    },
    stopRestoring,
    // Whether the value changing now is a restore's late items taking their slots.
    isFilling: (): boolean => filling,
  };
}

type Restoring = { value: unknown; keys: ReadonlyMap<number, string> };

type ValueSelection = ReturnType<typeof createValueSelection>;

export { createValueSelection, formatLabels, listOf, shapedForMultiple, type ValueSelection };
