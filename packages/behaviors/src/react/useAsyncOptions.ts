// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';

import {
  type AsyncOptions,
  type AsyncOptionsLoad,
  type AsyncOptionsOptions,
  type AsyncOptionsState,
  createAsyncOptions,
} from '../behaviors/lists/asyncOptions';
import { box } from './usePrimitive';

/**
 * Options loaded for what the user types, latest first. Pass `items`, `status` and `setQuery` to a
 * list with `filter: false`, and `loadMore` as its `onLoadMore`. `load` may be an inline function:
 * the latest one runs. The options are read once.
 * @stable
 */
export function useAsyncOptions<Item>(
  load: AsyncOptionsLoad<Item>,
  options?: AsyncOptionsOptions,
): AsyncOptionsState<Item> & Pick<AsyncOptions<Item>, 'setQuery' | 'reload' | 'loadMore'> {
  // Nothing loads while rendering, which React may repeat or throw away, or on the server. An
  // `immediate` load starts once the component mounts.
  const [{ helper, immediate, initial, latest, mounted }] = useState(() => {
    const latest = box(load);
    const helper = createAsyncOptions<Item>((query, context) => latest.get()(query, context), {
      ...options,
      immediate: false,
    });
    return {
      helper,
      immediate: !!options?.immediate,
      initial: helper.getState(),
      latest,
      mounted: box(false),
    };
  });
  useLayoutEffect(() => {
    latest.set(load);
  });
  // Cancels on unmount only. StrictMode unmounts and mounts again at once, which keeps the first load.
  useEffect(() => {
    mounted.set(true);
    const { status, items } = helper.getState();
    if (immediate && status === 'idle' && !items.length) helper.reload();
    return () => {
      mounted.set(false);
      queueMicrotask(() => {
        if (!mounted.get()) helper.cancel();
      });
    };
  }, [helper, immediate, mounted]);
  const state = useSyncExternalStore(helper.subscribe, helper.getState, helper.getState);
  return {
    ...state,
    // Until it starts, an immediate load shows as loading, so nothing says "no match" first.
    ...(immediate && state === initial && { status: 'loading' as const }),
    setQuery: helper.setQuery,
    reload: helper.reload,
    loadMore: helper.loadMore,
  };
}
