// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Single and multiple selection over string keys: choosing, toggling, Shift
// ranges from an anchor and toggling everything, as a listbox, a tree or a
// grid selects.
import {
  allToggled,
  isSameKeys,
  keysBetween,
  type RangeAnchor,
  rangeSelection,
  toggledKeys,
} from './listboxRange';

// Why a selection changed, passed on to the change it asks for (UI SDK's `Why`).
type Why<Reason extends string> = { reason: Reason; event?: Event };

/** @experimental */
type KeySelection<Reason extends string> = {
  toggle: (key: string, why: Why<Reason>) => void;
  replace: (key: string, why: Why<Reason>) => void;
  extend: (to: string, options: ExtendOptions, why: Why<Reason>) => void;
  toggleAll: (why: Why<Reason>) => void;
  anchor: () => string | null;
  resetAnchor: () => void;
};

/**
 * How `extend` makes a Shift range. `from`: where it starts without an anchor (the item focus
 * left). `additive`: keeps the selection made before the anchor. `toggle`: the range takes the
 * new state of `to` instead (selected when `to` wasn't, cleared when it was), the rest of the
 * selection stays and `to` becomes the anchor, as a table's Shift-click on checkboxes.
 * @experimental
 */
type ExtendOptions = { from: string | null; additive: boolean; toggle?: boolean };

// The model on keys it reads and writes through callbacks. `set` returns
// whether the change went through, so a refused one moves no anchor.
/** @experimental */
function createKeySelection<Reason extends string>(config: {
  keys: () => readonly string[];
  set: (keys: string[], why: Why<Reason>) => boolean;
  order: () => readonly string[];
  selectable: (key: string) => boolean;
}): KeySelection<Reason> {
  const { keys, set, order, selectable } = config;
  // Where Shift ranges start, set by every choice made without Shift.
  let anchor: RangeAnchor | null = null;

  return {
    toggle(key: string, why: Why<Reason>) {
      if (!selectable(key)) {
        return;
      }
      const next = toggledKeys(keys(), key);
      if (set(next, why)) {
        anchor = { key, base: next };
      }
    },
    replace(key: string, why: Why<Reason>) {
      if (!selectable(key)) {
        return;
      }
      if (!isSameKeys(keys(), [key]) && !set([key], why)) {
        return;
      }
      anchor = { key, base: [key] };
    },
    // Selects from the anchor to `to`. Without an anchor, the range starts at
    // `from`, the item focus was on, or at `to` itself.
    extend(to: string, { from, additive, toggle }: ExtendOptions, why: Why<Reason>) {
      const list = order();
      if (!anchor || !list.includes(anchor.key)) {
        anchor = { key: from ?? to, base: keys() };
      }
      if (toggle) {
        const current = keys();
        const range = keysBetween(list, anchor.key, to);
        const changed = new Set((range.length ? range : [to]).filter(selectable));
        const on = !current.includes(to);
        const kept = current.filter(key => !changed.has(key));
        // In list order, as the rows show; keys no item has keep their place after them.
        const chosen = new Set(on ? [...kept, ...changed] : kept);
        const next = [
          ...list.filter(key => chosen.has(key)),
          ...kept.filter(key => !list.includes(key)),
        ];
        if (isSameKeys(next, current) || set(next, why)) {
          anchor = { key: to, base: next };
        }
        return;
      }
      const next = rangeSelection(list, anchor, to, { additive, selectable });
      if (!isSameKeys(next, keys())) {
        set(next, why);
      }
    },
    toggleAll(why: Why<Reason>) {
      const next = allToggled(keys(), order().filter(selectable));
      if (!isSameKeys(next, keys())) {
        set(next, why);
      }
    },
    anchor: () => anchor?.key ?? null,
    resetAnchor() {
      anchor = null;
    },
  };
}

export { createKeySelection, type ExtendOptions, type KeySelection };
