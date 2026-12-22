import { useLayoutEffect } from 'react';
import type { ChartLayout } from '../../../primitives/chart/chartLayout';
import { chart } from '../../../primitives/chart/chartPrimitive';
import { useNearest } from '../../createParts';

/**
 * Hands the enclosing chart its geometry from a renderer that knows it from the inside, like a
 * component rendered in a recharts chart reading recharts' scales. Null clears it; unmounting too.
 * @experimental
 */
export function useChartLayout(layout: ChartLayout | null): void {
  const api = useNearest(chart)?.api;
  useLayoutEffect(() => {
    api?.setLayout(layout);
  }, [api, layout]);
  useLayoutEffect(() => () => api?.setLayout(null), [api]);
}
