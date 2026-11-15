// Checked state for a checkbox and a parent "select all" over a flat group:
// `indeterminate` while only some of the group is checked. Pure; the tree
// version, with cascading, is `collections/treeChecked`.

/**
 * A checkbox: checked, unchecked, or `"indeterminate"` (`aria-checked="mixed"`).
 * @stable
 */
type CheckedState = boolean | 'indeterminate';

/** What a click or Space makes of a checkbox: indeterminate and unchecked check, checked unchecks. */
function nextChecked(state: CheckedState): boolean {
  return state !== true;
}

/**
 * A parent "select all" over `all`: checked when every key is in `value`,
 * unchecked when none is (or `all` is empty), else indeterminate. Keys in
 * `value` outside `all` don't count. Pass only the enabled keys as `all` when
 * disabled ones shouldn't hold the parent back.
 */
function groupChecked(all: readonly string[], value: readonly string[]): CheckedState {
  const checked = new Set(value);
  const count = all.filter(key => checked.has(key)).length;
  return count === 0 ? false : count === all.length ? true : 'indeterminate';
}

/**
 * The value after a click on the parent: when all of `all` is checked, takes
 * it out of `value`; otherwise adds what's missing, after what's there.
 * Keys outside `all` stay.
 */
function toggleAll(all: readonly string[], value: readonly string[]): string[] {
  if (groupChecked(all, value) === true) {
    const group = new Set(all);
    return value.filter(key => !group.has(key));
  }
  const checked = new Set(value);
  return [...value, ...all.filter(key => !checked.has(key))];
}

export { type CheckedState, groupChecked, nextChecked, toggleAll };
