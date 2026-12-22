// Spies on the behaviors watchers' `add` through their realm record (`wds.watchers@1`), the
// protocol every kernel copy on the page shares, so a lab test sees which instances join.
import { rs } from '@rstest/core';

interface Joined {
  name: string;
  parts: Map<string, { el: HTMLElement }>;
}
type Add = (instance: Joined) => () => void;

/** Spies on `add` until the returned `restore` runs. Call it after the kernel has loaded. */
export function watchAdd() {
  const realm = (globalThis as Record<symbol, { watchers: { add?: Add } } | undefined>)[
    Symbol.for('wds.watchers@1')
  ];
  if (!realm) throw new Error('watchAdd: no behaviors kernel on the page');
  const { watchers } = realm;
  const saved = watchers.add;
  const add = rs.fn<Add>(() => () => undefined);
  watchers.add = add;
  const restore = () => {
    watchers.add = saved;
  };
  return { add, restore };
}
