import { entry } from './store';
import type { Store } from './types';

// Mounted parts by store and key. Two parts of a kind share one id (Ark's), so the reference
// stays while any of them is mounted, as Ark's `getElementById` check keeps it (R288a).
const mountedParts = new WeakMap<object, Map<string, number>>();

/** A mounted part the control references: set while one is in the DOM. */
export function mounted<K extends string>(store: Store<Record<K, boolean>>, key: K) {
  const counts = mountedParts.get(store) ?? new Map<string, number>();
  mountedParts.set(store, counts);
  counts.set(key, (counts.get(key) ?? 0) + 1);
  store.set(entry(key, true));
  return () => {
    const left = (counts.get(key) ?? 1) - 1;
    counts.set(key, left);
    if (!left) store.set(entry(key, false));
  };
}
