import { use, useId, useLayoutEffect } from 'react';

import { DataChartContext, type DataChartMark } from './DataChartContext';

/**
 * Tells the chart a bar or area mark draws `series` (all when absent), so the plot stacks or
 * groups exactly those and a line over them keeps its own value. Before paint: no flash.
 */
export function useDataChartMark(kind: DataChartMark['kind'], series?: string | readonly string[]) {
  const { setMarks } = use(DataChartContext);
  const id = useId();
  const keys =
    series === undefined ? null : typeof series === 'string' ? series : series.join('\n');
  useLayoutEffect(() => {
    const mark = { kind, series: keys === null ? null : keys.split('\n') };
    setMarks?.(marks => ({ ...marks, [id]: mark }));
    return () =>
      setMarks?.(marks => Object.fromEntries(Object.entries(marks).filter(([key]) => key !== id)));
  }, [setMarks, id, kind, keys]);
}
