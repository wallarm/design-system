import { createChange } from '../kernel/createChange';
import type { PrimitiveContext } from '../kernel/types';

export type DisclosureReason = 'trigger-press' | 'imperative';

export interface DisclosureOptions<S> {
  /** The state key holding the open keys as `string[]` (single mode keeps at most one). */
  key: keyof S & string;
  /** Items open independently; otherwise opening one closes the other. */
  multiple: () => boolean;
  /** Single: the open item can be closed, leaving none open. Multiple items always close. */
  collapsible: () => boolean;
}

export interface Disclosure {
  isOpen(key: string): boolean;
  /** A trigger pressed: opens or closes `key`. Returns whether the result is in effect. */
  toggle(key: string, event?: Event): boolean;
  /** Opens `key` (true if already open); false when canceled. */
  open(key: string, event?: Event): boolean;
  /** Closes `key` (true if already closed); false when canceled or refused (single, not collapsible). */
  close(key: string, event?: Event): boolean;
}

/**
 * A set of open items in one `string[]` state field, written through `createChange`, so
 * `on<Key>Change(value, details)`, controlled mode and `cancel()` work.
 */
export function createDisclosure<O, S>(
  ctx: PrimitiveContext<O, S>,
  options: DisclosureOptions<S>,
): Disclosure {
  const change = createChange(ctx);
  const { key } = options;
  const openKeys = () => (ctx.store.get()[key] as readonly string[] | undefined) ?? [];
  const isOpen = (item: string) => openKeys().includes(item);
  const write = (value: string[], reason: DisclosureReason, event?: Event) =>
    change(key, value as S[typeof key], { reason, event });

  const open = (item: string, reason: DisclosureReason, event?: Event) =>
    isOpen(item) || write(options.multiple() ? [...openKeys(), item] : [item], reason, event);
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
    open: (item, event) => open(item, 'imperative', event),
    close: (item, event) => close(item, 'imperative', event),
  };
}
