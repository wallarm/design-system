import { createChange } from '../../kernel/createChange';
import type { FieldOf, PrimitiveContext } from '../../kernel/types';

/** @stable */
export type DisclosureReason = 'trigger-press' | 'list-navigation' | 'find-in-page' | 'imperative';

/** @experimental */
export interface DisclosureOptions<S, Key extends keyof S & string = keyof S & string> {
  /** The state key holding the open keys as `string[]` (single mode keeps at most one). */
  key: Key;
  /** Items open independently; otherwise opening one closes the other. */
  multiple: () => boolean;
  /** Single: the open item can be closed, leaving none open. Multiple items always close. */
  collapsible: () => boolean;
  /**
   * Runs before a change is asked for, with the open keys it would leave; `false` stops it (an
   * accordion item's own `onOpenChange` canceling).
   */
  before?: (value: string[], reason: DisclosureReason, event?: Event) => boolean;
}

/** @experimental */
export interface Disclosure {
  isOpen(key: string): boolean;
  /** A trigger pressed: opens or closes `key`. Returns whether the result is in effect. */
  toggle(key: string, event?: Event): boolean;
  /**
   * Opens `key`, or several keys in one change (a tree's `*`); true if already open, false when
   * canceled. Single mode keeps the last key given. `reason` is the user action behind it (a
   * tree's arrow keys send `list-navigation`, as UI SDK's); `imperative` for an api call with no user event.
   */
  open(key: string | readonly string[], event?: Event, reason?: DisclosureReason): boolean;
  /** Closes `key` (true if already closed); false when canceled or refused (single, not collapsible). */
  close(key: string, event?: Event, reason?: DisclosureReason): boolean;
  /** Opens exactly `keys` in one change (single mode keeps the last); false when canceled. */
  set(keys: readonly string[], event?: Event, reason?: DisclosureReason): boolean;
}

/**
 * A set of open items in one `string[]` state field, written through `createChange`, so
 * `on<Key>Change(value, details)`, controlled mode and `cancel()` work.
 * @experimental
 */
export function createDisclosure<
  O,
  S extends Partial<Record<Key, string[]>>,
  Key extends FieldOf<S, string[]> = FieldOf<S, string[]>,
>(ctx: PrimitiveContext<O, S>, options: DisclosureOptions<S, Key>): Disclosure {
  // `Key` holds a `string[]` that a `string[]` can be written to.
  const change: {
    to(
      key: Key,
      value: string[] | undefined,
      details: { reason: DisclosureReason; event?: Event },
    ): boolean;
  }['to'] = createChange(ctx);
  const { key } = options;
  const openIn = (state: Partial<Record<Key, string[]>>) => state[key];
  const openKeys = (): readonly string[] => openIn(ctx.store.get()) ?? [];
  const isOpen = (item: string) => openKeys().includes(item);
  const write = (value: string[], reason: DisclosureReason, event?: Event) =>
    (options.before?.(value, reason, event) ?? true) && change(key, value, { reason, event });

  const open = (items: string | readonly string[], reason: DisclosureReason, event?: Event) => {
    const add = (typeof items === 'string' ? [items] : items).filter(item => !isOpen(item));
    const last = add.at(-1);
    if (last === undefined) return true;
    return write(options.multiple() ? [...openKeys(), ...add] : [last], reason, event);
  };
  const close = (item: string, reason: DisclosureReason, event?: Event) => {
    if (!isOpen(item)) return true;
    if (!options.multiple() && !options.collapsible()) return false;
    return write(
      openKeys().filter(other => other !== item),
      reason,
      event,
    );
  };

  return {
    isOpen,
    toggle: (item, event) =>
      isOpen(item) ? close(item, 'trigger-press', event) : open(item, 'trigger-press', event),
    open: (item, event, reason = 'imperative') => open(item, reason, event),
    close: (item, event, reason = 'imperative') => close(item, reason, event),
    set: (items, event, reason = 'imperative') =>
      write(options.multiple() ? [...items] : items.slice(-1), reason, event),
  };
}
