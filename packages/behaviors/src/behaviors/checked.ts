// Checked state for a checkbox and a parent "select all" over a flat group:
// `indeterminate` while only some of the group is checked. Pure; the tree
// version, with cascading, is `collections/treeChecked`.

/**
 * A checkbox: checked, unchecked, or `"indeterminate"` (`aria-checked="mixed"`).
 * @stable
 */
type CheckedState = boolean | 'indeterminate';

/**
 * What a click or Space makes of a checkbox: indeterminate and unchecked check, checked unchecks.
 * @experimental
 */
function nextChecked(state: CheckedState): boolean {
  return state !== true;
}

/**
 * A parent "select all" over `all`: checked when every key is in `value`,
 * unchecked when none is (or `all` is empty), else indeterminate. Keys in
 * `value` outside `all` don't count. Pass only the enabled keys as `all` when
 * disabled ones shouldn't hold the parent back.
 * @stable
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
 * @stable
 */
function toggleAll(all: readonly string[], value: readonly string[]): string[] {
  if (groupChecked(all, value) === true) {
    const group = new Set(all);
    return value.filter(key => !group.has(key));
  }
  const checked = new Set(value);
  return [...value, ...all.filter(key => !checked.has(key))];
}

/**
 * A label's click handler for a native input inside it. A label activates its first labelable
 * descendant, so a button in the label text before the input (an info tooltip) would take the
 * click: send a click on the label's own content to the input instead. `htmlFor` would do it too,
 * but would tie the input's id to the kernel's and break a consumer `id`.
 */
function clickOwnInput(event: Event, label: HTMLElement): void {
  const input = label.querySelector('input');
  const control = (label as HTMLLabelElement).control;
  if (!input || !control || control === input) return;
  const target = event.target as Node;
  // A click on the button itself, or the one the label already sent on, or the input's own.
  if (control.contains(target) || input.contains(target)) return;
  event.preventDefault();
  input.click();
}

export { type CheckedState, clickOwnInput, groupChecked, nextChecked, toggleAll };
