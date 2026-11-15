/** Root option overriding generated ids per slot: `ids={{ trigger: key => `tab-${key}` }}`. */
export type Ids<Slot extends string = string> = Partial<Record<Slot, (key?: string) => string>>;

/**
 * A part's generated id. The key is URI-encoded with `%` replaced by `_`, so any value
 * (spaces included) makes a valid idref token.
 */
export function partId(instanceId: string, slot: string, key?: string): string {
  const base = `${instanceId}-${slot}`;
  return key === undefined ? base : `${base}-${encodeURIComponent(key).replace(/%/g, '_')}`;
}

/** The id of `slot`/`key`: the root's `ids` override when given, else `partId`. */
export function slotId(instanceId: string, options: unknown, slot: string, key?: string): string {
  const ids = (options as { ids?: Ids } | undefined)?.ids;
  return ids?.[slot]?.(key) ?? partId(instanceId, slot, key);
}
