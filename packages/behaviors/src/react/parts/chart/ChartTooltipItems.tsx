import { Fragment, type ReactNode } from 'react';
import type { ChartPointInfo } from '../../../primitives/chart/chartReadout';
import { columnInfo, pointInfo } from '../../../primitives/chart/chartReadout';
import { useChartState } from './useChartState';

/** @experimental */
export interface ChartTooltipItemsProps {
  /** Renders a row of the tooltip. */
  children: (point: ChartPointInfo) => ReactNode;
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
  return points.map(point => <Fragment key={point.pointKey}>{children(point)}</Fragment>);
}
