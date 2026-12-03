// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Single and multiple selection over string keys: choosing, toggling, Shift
// ranges from an anchor and toggling everything, as a listbox, a tree or a
// grid selects.
import {
  allToggled,
  isSameKeys,
  type RangeAnchor,
  rangeSelection,
  toggledKeys,
} from './listboxRange';

// Why a selection changed, passed on to the change it asks for.
/** @experimental */
type ChangeReason<Reason extends string> = { reason: Reason; event?: Event };

/** @experimental */
type KeySelection<Reason extends string> = {
  toggle: (key: string, why: ChangeReason<Reason>) => void;
  replace: (key: string, why: ChangeReason<Reason>) => void;
  extend: (
    to: string,
    options: { from: string | null; additive: boolean },
    why: ChangeReason<Reason>,
  ) => void;
  toggleAll: (why: ChangeReason<Reason>) => void;
  anchor: () => string | null;
  resetAnchor: () => void;
};

// The model on keys it reads and writes through callbacks. `set` returns
// whether the change went through, so a refused one moves no anchor.
/** @experimental */
function createKeySelection<Reason extends string>(config: {
  keys: () => readonly string[];
  set: (keys: string[], why: ChangeReason<Reason>) => boolean;
  order: () => readonly string[];
  selectable: (key: string) => boolean;
}): KeySelection<Reason> {
  const { keys, set, order, selectable } = config;
  // Where Shift ranges start, set by every choice made without Shift.
  let anchor: RangeAnchor | null = null;

  return {
    toggle(key: string, why: ChangeReason<Reason>) {
      if (!selectable(key)) {
        return;
      }
      const next = toggledKeys(keys(), key);
      if (set(next, why)) {
        anchor = { key, base: next };
      }
    },
    replace(key: string, why: ChangeReason<Reason>) {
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
    extend(
      to: string,
      { from, additive }: { from: string | null; additive: boolean },
      why: ChangeReason<Reason>,
    ) {
      const list = order();
      if (!anchor || !list.includes(anchor.key)) {
        anchor = { key: from ?? to, base: keys() };
      }
      const next = rangeSelection(list, anchor, to, { additive, selectable });
      if (!isSameKeys(next, keys())) {
        set(next, why);
      }
    },
    toggleAll(why: ChangeReason<Reason>) {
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

export { type ChangeReason, createKeySelection, type KeySelection };
