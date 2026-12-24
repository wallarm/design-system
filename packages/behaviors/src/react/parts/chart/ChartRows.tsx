import type { ReactNode } from 'react';

import { ChartRowContext } from './ChartRowContext';
import { useChartState } from './useChartState';

/**
 * A row as `ChartRows` hands it to its render function.
 * @experimental
 */
export interface ChartRowInfo {
  /** The row's index in the model: what `model.value(index, column)` takes. */
  index: number;
  /**
   * The row's place among the visible rows (-1 when hidden): what a layout over visible rows (a
   * heatmap's y) takes, so a hidden row leaves no gap.
   */
  position: number;
  key: string;
  label: string;
  /** The row's palette tone, when its model gives one. */
  tone: string | undefined;
  hidden: boolean;
}

/** @experimental */
export interface ChartRowsProps {
  /** Every row, hidden ones too: for a legend. Default: the visible rows. */
  all?: boolean;
  /** Only the rows with these keys, in the model's order. */
  only?: string | readonly string[];
  /**
   * Renders a row: a series' mark, a heatmap's row of cells, a legend item. Gets the row, its
   * place in this list and the whole list (a side-by-side bar takes its share by them).
   */
  children: (row: ChartRowInfo, index: number, rows: readonly ChartRowInfo[]) => ReactNode;
}

/**
 * Renders its function child once a row of the model, in order; `ChartCells` inside reads the row.
 * @experimental
 */
export function ChartRows({ all, only, children }: ChartRowsProps) {
  const model = useChartState(state => state.model);
  const hidden = useChartState(state => state.hidden);
  const visible = useChartState((_, api) => api.visibleRows());
  const keys = only === undefined ? null : typeof only === 'string' ? [only] : only;
  const indexes = (all ? model.rows.map((_, i) => i) : visible).filter(
    index => !keys || keys.includes(model.rows[index]?.key ?? ''),
  );
  const rows = indexes.map(index => {
    const row = model.rows[index] ?? { key: '', label: '' };
    return {
      index,
      position: visible.indexOf(index),
      key: row.key,
      label: row.label,
      tone: row.tone,
      hidden: hidden.includes(row.key),
    };
  });
  return rows.map((row, i) => (
    <ChartRowContext key={row.key} value={row.index}>
      {children(row, i, rows)}
    </ChartRowContext>
  ));
}
