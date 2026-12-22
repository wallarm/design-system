import type { ReactNode } from 'react';
import { ChartRowContext } from './ChartRowContext';
import { useChartState } from './useChartState';

/**
 * A row as `ChartRows` hands it to its render function.
 * @experimental
 */
export interface ChartRowInfo {
  index: number;
  key: string;
  label: string;
  hidden: boolean;
}

/** @experimental */
export interface ChartRowsProps {
  /** Every row, hidden ones too: for a legend. Default: the visible rows. */
  all?: boolean;
  /** Renders a row: a series' line, a heatmap's row of cells, a legend item. */
  children: (row: ChartRowInfo) => ReactNode;
}

/**
 * Renders its function child once a row of the model, in order; `ChartCells` inside reads the row.
 * @experimental
 */
export function ChartRows({ all, children }: ChartRowsProps) {
  const model = useChartState(state => state.model);
  const hidden = useChartState(state => state.hidden);
  const visible = useChartState((_, api) => api.visibleRows());
  const indexes = all ? model.rows.map((_, i) => i) : visible;
  return indexes.map(index => {
    const row = model.rows[index];
    if (!row) return null;
    return (
      <ChartRowContext key={row.key} value={index}>
        {children({ index, key: row.key, label: row.label, hidden: hidden.includes(row.key) })}
      </ChartRowContext>
    );
  });
}
