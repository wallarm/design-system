// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { checkPrevented, DEV, expectControlled } from '#dev';
import { trackInput } from './modality';
import { checkEvent } from './reasons';
import { changeSource, createDetails, withSource } from './source';
import type { ChangeSource, PrimitiveContext } from './types';
import { afterChange, cancels } from './watchers';

/**
 * Returns `change(key, value, details)`: calls `on<Key>Change(value, details)` first, then writes the
 * store only if the key is uncontrolled, the callback didn't `cancel()` and didn't ask for another
 * change of the same key (the inner change wins). When the store already holds `value`, it does
 * nothing: the callback isn't called. A key is controlled when `ctx.controlled` lists it and its
 * option is defined. Returns whether `value` is now in effect: true for a no-op; false when canceled or superseded by a nested change (a revert included), and
 * for a nested ask of the value an outer change is still committing. Controlled, true means
 * accepted — the parent owns the value. `force` asks even when the store already holds `value`: a
 * controlled request that returns to the committed value while an earlier ask is still uncommitted.
 *
 * Every field of `details` reaches the callback, extra ones (`card`, `from`) included. The details
 * carry `source` (from the reason, the event and the change running now, or as given),
 * and the callback and the store write run under it, so what they set off reports it too. A
 * controlled value the owner hands back through `setOptions` lands under it as well. Input tracking
 * starts as it is made, so the first change already knows the key or pointer behind it.
 *
 * `change.to(key)` is the value the key is changing to while its callback runs, else the one it has.
 * @stable
 */
export function createChange<O, S>(ctx: PrimitiveContext<O, S>) {
  const { store, options, controlled } = ctx;
  trackInput();
  // What each controlled key was last asked for, and by whom, until the owner's next options.
  const requested = new Map<string, { value: unknown; source: ChangeSource }>();
  // How many changes each key was asked for, so a change asked from inside its callback stands.
  const asked = new Map<string, number>();
  // The value each key is changing to while its callback runs.
  const changing = new Map<string, unknown>();

  // A controlled key's next options report the source of the change that asked for them.
  ctx.syncedSource?.(synced => {
    let source: ChangeSource | undefined;
    for (const [key, entry] of requested) {
      if (!(key in synced)) continue;
      if (Object.is((synced as Record<string, unknown>)[key], entry.value)) source = entry.source;
      requested.delete(key);
    }
    return source;
  });

  // Generic, so a caller's own details interface passes as well as a literal with extra fields.
  const change = <
    K extends keyof S & string,
    D extends { reason: string; event?: Event | undefined; source?: ChangeSource | undefined },
  >(
    key: K,
    value: S[K],
    details: D,
    force = false,
  ): boolean => {
    if (changing.has(key) && Object.is(changing.get(key), value)) return false;
    const ask = (asked.get(key) ?? 0) + 1;
    asked.set(key, ask);
    if (!force && Object.is(store.get()[key], value)) return true;

    const previous = store.get()[key];
    const { reason, event } = details;
    const callbackDetails = createDetails(details, details.source ?? changeSource(reason, event));
    if (DEV) checkEvent(reason, event, ctx.id);
    const current = options() as Record<string, unknown>;
    const isControlled = controlled.includes(key) && current[key] !== undefined;
    const outer = changing.has(key);
    const outerValue = changing.get(key);
    changing.set(key, value);
    let accepted = false;
    try {
      withSource(callbackDetails.source, () => {
        const name = `on${key.charAt(0).toUpperCase()}${key.slice(1)}Change`;
        const callback = current[name];
        if (typeof callback === 'function') {
          const prevented = DEV && !!event?.defaultPrevented;
          callback(value, callbackDetails);
          if (DEV) checkPrevented(name, prevented, callbackDetails, ctx.name);
        }
        accepted = !callbackDetails.canceled && asked.get(key) === ask;
        if (accepted && !isControlled) store.set({ [key]: value } as unknown as Partial<S>);
      });
    } finally {
      if (outer) changing.set(key, outerValue);
      else changing.delete(key);
    }
    if (!accepted) {
      if (callbackDetails.canceled) {
        for (const heard of cancels) heard(ctx.id, key, callbackDetails.source);
      }
      return false;
    }
    afterChange(ctx as PrimitiveContext<unknown, unknown>, key, value, callbackDetails, previous);
    if (isControlled) {
      requested.set(key, { value, source: callbackDetails.source });
      if (DEV) {
        const { name: component } = ctx;
        const info = { component, key, value, reason, source: callbackDetails.source };
        expectControlled(ctx, info, () => (options() as Record<string, unknown>)[key]);
      }
    }
    return true;
  };
  // After UI SDK `changingTo` (a07c1cc8): what a view that writes the value back asks for again.
  const to = <K extends keyof S & string>(key: K) =>
    (changing.has(key) ? changing.get(key) : store.get()[key]) as S[K];
  return Object.assign(change, { to });
}
