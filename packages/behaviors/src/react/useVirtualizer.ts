import { useLayoutEffect, useState, useSyncExternalStore } from 'react';

import {
  createVirtualizer,
  type VirtualItem,
  type Virtualizer,
  type VirtualizerOptions,
} from '../behaviors/lists/virtualizer';
import { prop } from '../kernel/narrow';
import { box } from './usePrimitive';

/**
 * One virtualizer for the component's lifetime; its option getters read the latest committed
 * options. Returns values, not getters, so React Compiler re-renders on change (R90). Connect the
 * scroller with `ref={virtualizer.connect}`; call `virtualizer.refresh()` in a layout effect when
 * the rows change without a scroll.
 * @stable
 */
export function useVirtualizer(options: VirtualizerOptions): {
  items: readonly VirtualItem[];
  size: number;
  virtualizer: Virtualizer;
} {
  const [{ virtualizer, latest }] = useState(() => {
    const latest = box(options);
    // Every option read goes to the latest options, so a new `count` or `keep` needs no new instance.
    const read = new Proxy<VirtualizerOptions>(
      { ...options },
      {
        get: (_, name) => prop(latest.get(), name),
      },
    );
    return { latest, virtualizer: createVirtualizer(read) };
  });
  useLayoutEffect(() => {
    latest.set(options);
  });
  const items = useSyncExternalStore(virtualizer.subscribe, virtualizer.items, virtualizer.items);
  const size = useSyncExternalStore(virtualizer.subscribe, virtualizer.size, virtualizer.size);
  return { items, size, virtualizer };
}
