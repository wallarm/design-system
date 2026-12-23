import { prop } from './narrow';

/**
 * Root option overriding generated ids per slot: `ids={{ trigger: key => `tab-${key}` }}`.
 * @stable
 */
export type Ids<Slot extends string = string> = Partial<Record<Slot, (key?: string) => string>>;

/**
 * A part's generated id. The key is URI-encoded with `%` replaced by `_`, so any value
 * (spaces included) makes a valid idref token; a literal `_` is escaped first (`_5F`) so two
 * keys never share an id.
 * @stable
 */
export function partId(instanceId: string, slot: string, key?: string): string {
  const base = `${instanceId}-${slot}`;
  return key === undefined
    ? base
    : `${base}-${encodeURIComponent(key).replace(/_/g, '%5F').replace(/%/g, '_')}`;
}

/** The id of `slot`/`key`: the root's `ids` override when given, else `partId`. */
export function slotId(instanceId: string, options: unknown, slot: string, key?: string): string {
  const id = prop(prop(options, 'ids'), slot);
  const given: unknown = typeof id === 'function' ? id(key) : undefined;
  return typeof given === 'string' ? given : partId(instanceId, slot, key);
}
