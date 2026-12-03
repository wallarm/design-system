import type { ChangeDetails, PrimitiveContext } from './types';

/**
 * Returns `change(key, value, details)`: calls `on<Key>Change(value, details)` first, then writes the
 * store only if the key is uncontrolled, the callback didn't `cancel()` and didn't ask for another
 * change of the same key (the inner change wins). A key is controlled when `ctx.controlled` lists it
 * and its option is defined. Returns whether `value` is now in effect: true for a no-op (the store
 * already holds it); false when canceled or superseded by a nested change (a revert included), and
 * for a nested ask of the value an outer change is still committing. Controlled, true means
 * accepted — the parent owns the value. `force` asks even when the store already holds `value`: a
 * controlled request that returns to the committed value while an earlier ask is still uncommitted.
 * @stable
 */
export function createChange<O, S>(ctx: PrimitiveContext<O, S>) {
  const { store, options, controlled } = ctx;
  // How many changes each key was asked for, so a change asked from inside its callback stands.
  const asked = new Map<string, number>();
  // The value each key is changing to while its callback runs.
  const changing = new Map<string, unknown>();

  return <K extends keyof S & string>(
    key: K,
    value: S[K],
    details: { reason: string; event?: Event },
    force = false,
  ): boolean => {
    if (changing.has(key) && Object.is(changing.get(key), value)) return false;
    const ask = (asked.get(key) ?? 0) + 1;
    asked.set(key, ask);
    if (!force && Object.is(store.get()[key], value)) return true;

    let canceled = false;
    const callbackDetails: ChangeDetails = {
      ...details,
      cancel() {
        canceled = true;
      },
      get canceled() {
        return canceled;
      },
    };
    const current = options() as Record<string, unknown>;
    const isControlled = controlled.includes(key) && current[key] !== undefined;
    const outer = changing.has(key);
    const outerValue = changing.get(key);
    changing.set(key, value);
    let accepted = false;
    try {
      const callback = current[`on${key.charAt(0).toUpperCase()}${key.slice(1)}Change`];
      if (typeof callback === 'function') callback(value, callbackDetails);
      accepted = !canceled && asked.get(key) === ask;
      if (accepted && !isControlled) store.set({ [key]: value } as unknown as Partial<S>);
    } finally {
      if (outer) changing.set(key, outerValue);
      else changing.delete(key);
    }
    return accepted;
  };
}
