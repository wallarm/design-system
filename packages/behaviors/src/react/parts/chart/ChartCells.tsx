import { Fragment, type ReactNode, useContext } from 'react';

import type { ChartPointInfo } from '../../../primitives/chart/chartReadout';
import { pointInfo } from '../../../primitives/chart/chartReadout';
import { ChartRowContext } from './ChartRowContext';
import { useChartState } from './useChartState';

/** @experimental */
export interface ChartCellsProps {
  /** The row; default the enclosing `ChartRows`' row. */
  row?: number;
  /** Renders a cell (a point, a bar, a heatmap cell); a missing value has `value: null`. */
  children: (cell: ChartPointInfo) => ReactNode;
}

/**
 * Renders its function child once a column of a row: the marks of a series or a heatmap row.
 * @experimental
 */
export function ChartCells({ row, children }: ChartCellsProps) {
  const enclosing = useContext(ChartRowContext);
  const model = useChartState(state => state.model);
  const index = row ?? enclosing ?? 0;
  return model.columns.map((column, c) => (
    <Fragment key={column.key}>{children(pointInfo(model, { row: index, column: c }))}</Fragment>
  ));
}
