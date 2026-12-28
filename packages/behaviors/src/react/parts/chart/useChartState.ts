import { useSyncExternalStore } from 'react';

import { devError } from '#dev';

import { type ChartApi, type ChartState, chart } from '../../../primitives/chart/chartPrimitive';
import { useNearest } from '../../createParts';

/**
 * `select(state, api)` of the enclosing `ChartRoot`, re-rendering only when what it returns
 * changes (`Object.is`): select a field or a string, never a new object, so a pointer move
 * re-renders only the parts that read the active point. The state is the store's, a commit behind
 * a controlled option.
 * @experimental
 */
export function useChartState<T>(select: (state: ChartState, api: ChartApi) => T): T {
  const handle = useNearest(chart);
  if (!handle) throw devError('WDS-B026', '[behaviors] useChartState must be inside <ChartRoot>.');
  const { store } = handle.instance;
  const read = () => select(store.get(), handle.api);
  return useSyncExternalStore(store.subscribe, read, read);
}
