import { Fragment, type ReactNode } from 'react';

import type { ChartPointInfo } from '../../../primitives/chart/chartReadout';
import { columnInfo, pointInfo, pointText } from '../../../primitives/chart/chartReadout';
import { useChartState } from './useChartState';

/** @experimental */
export interface ChartTooltipItemsProps {
  /**
   * Renders a row of the tooltip. Default: a `chart-tooltip-item` with the point's readout text,
   * its row's key and tone as `data-row` and `data-tone`.
   */
  children?: (point: ChartPointInfo) => ReactNode;
}

/**
 * The tooltip's rows: the active point, or with `readout="column"` every visible point of its
 * column. The texts are the readout's, so the tooltip says what a screen reader hears.
 * @experimental
 */
export function ChartTooltipItems({ children }: ChartTooltipItemsProps) {
  const active = useChartState(state => state.active);
  const model = useChartState(state => state.model);
  const readout = useChartState(state => state.readout);
  const rows = useChartState((_, api) => api.visibleRows());
  if (!active) return null;
  const points =
    readout === 'column' ? columnInfo(model, active.column, rows) : [pointInfo(model, active)];
  return points.map(point => (
    <Fragment key={point.pointKey}>
      {children ? (
        children(point)
      ) : (
        <div data-slot='chart-tooltip-item' data-row={point.rowKey} data-tone={point.tone}>
          {pointText(model, point)}
        </div>
      )}
    </Fragment>
  ));
}
