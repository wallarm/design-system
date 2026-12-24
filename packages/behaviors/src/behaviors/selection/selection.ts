import { createKeySelection } from '../../collections/selectionModel';
import { createChange } from '../../kernel/createChange';
import type { PrimitiveContext, StateKey } from '../../kernel/types';

/** @experimental */
export type SelectionMode = 'single' | 'multiple';
/**
 * UI SDK's words: Ctrl or ⌘ with A is `list-navigation` too, and `set` (an api or agent call) is
 * `imperative`.
 * @experimental
 */
export type SelectionReason = 'item-press' | 'list-navigation' | 'imperative';

/**
 * What a selection's state key holds: `string | null` (single) or `string[]` (multiple).
 * @experimental
 */
export type SelectionValue = string | null | undefined | readonly string[];

/** @experimental */
export interface SelectionOptions<S, Key extends string = StateKey<S, SelectionValue>> {
  /** The state key holding `string | null` (single) or `string[]` (multiple). */
  key: Key;
  mode: () => SelectionMode;
  /** Single: pressing the selected item clears it (ToggleGroup). Defaults to `false`. */
  deselect?: () => boolean;
  /** Selection follows roving focus (RadioGroup, automatic Tabs). Defaults to `false`. */
  followFocus?: () => boolean;
  /**
   * Multiple: a Shift press gives the range from the anchor the pressed item's new state and keeps
   * the rest, as DS Table and Selection checkboxes do, instead of selecting just the range. Until
   * a press sets the anchor, a Shift press toggles just the item (`from` is ignored).
   * Defaults to `false`.
   */
  toggleRange?: () => boolean;
  /** The item keys in list order, for Shift ranges. Defaults to none (a range is the pressed key). */
  order?: () => readonly string[];
  /** Keys that can't be selected: presses, ranges and select-all skip them. */
  disabled?: (key: string) => boolean;
}

/** @experimental */
export interface Selection {
  isSelected(key: string): boolean;
  /**
   * An item pressed. Single selects it (or clears it with `deselect`); multiple toggles it, Shift
   * selects the range from the anchor (adding to the earlier selection with `meta` too, or giving
   * the range the item's new state with `toggleRange`); with no
   * anchor yet the range starts at `from` (the item focus left), else at the key. Returns whether
   * the result is in effect: false for a disabled key or a canceled change.
   */
  press(
    key: string,
    event?: Event,
    modifiers?: { shift?: boolean; meta?: boolean; from?: string },
  ): boolean;
  /** Roving focus moved to `key`: selects only it when `followFocus`, otherwise a no-op (false). */
  focusMoved(key: string, event?: Event): boolean;
  /** Multiple only: adds every enabled key of `keys`. False in single mode or with none enabled. */
  selectAll(keys: string[], event?: Event): boolean;
  /** The selected keys, as stored: a controlled key no item has is kept, never rewritten. */
  keysOf(): string[];
  /**
   * Selects exactly `keys` (single mode keeps the first, or none): reason `imperative`. An agent's
   * `setValue`. False when canceled.
   */
  set(keys: readonly string[], event?: Event): boolean;
}

/**
 * Single or multiple selection over string keys in one state field, written through
 * `createChange`, so `on<Key>Change(value, details)`, controlled mode and `cancel()` work.
 * @experimental
 */
export function createSelection<
  O,
  S extends Record<Key, SelectionValue>,
  Key extends string = StateKey<S, SelectionValue>,
>(ctx: PrimitiveContext<O, S>, options: SelectionOptions<S, Key>): Selection {
  // The key's own field, so a written value is the field's type whatever mode picks.
  const own: PrimitiveContext<O, Record<Key, SelectionValue>> = ctx;
  const change = createChange(own);
  const { key } = options;
  const single = () => options.mode() === 'single';
  const selectable = (item: string) => !options.disabled?.(item);

  function keysOf(): string[] {
    const value: SelectionValue = ctx.store.get()[key];
    if (typeof value === 'string') return [value];
    return value ? [...value] : [];
  }

  // The result of the last write, so `press` can report it; undefined when nothing was written.
  let written: boolean | undefined;
  const write = (keys: string[], why: { reason: SelectionReason; event?: Event }) => {
    const value = single() ? (keys[0] ?? null) : keys;
    written = change(key, value, why);
    return written;
  };
  const model = createKeySelection<SelectionReason>({
    keys: keysOf,
    set: write,
    order: () => options.order?.() ?? [],
    selectable,
  });
  const run = (step: () => void) => {
    written = undefined;
    step();
    return written ?? true;
  };

  return {
    isSelected: item => keysOf().includes(item),
    press(item, event, modifiers = {}) {
      if (!selectable(item)) return false;
      const why = { reason: 'item-press' as const, event };
      return run(() => {
        if (single()) {
          if (keysOf().includes(item)) {
            if (options.deselect?.()) model.toggle(item, why);
          } else model.replace(item, why);
        } else if (modifiers.shift) {
          const toggle = Boolean(options.toggleRange?.());
          // DS toggles just the pressed row until a press sets the anchor; focus doesn't start it.
          const from = toggle ? null : (modifiers.from ?? null);
          model.extend(item, { from, additive: Boolean(modifiers.meta), toggle }, why);
        } else model.toggle(item, why);
      });
    },
    focusMoved(item, event) {
      if (!options.followFocus?.() || !selectable(item)) return false;
      return run(() => model.replace(item, { reason: 'list-navigation', event }));
    },
    selectAll(keys, event) {
      const enabled = keys.filter(selectable);
      if (single() || !enabled.length) return false;
      const current = keysOf();
      const added = enabled.filter(item => !current.includes(item));
      return added.length
        ? write([...current, ...added], { reason: 'list-navigation', event })
        : true;
    },
    keysOf,
    set: (keys, event) => write([...keys], { reason: 'imperative', event }),
  };
}
