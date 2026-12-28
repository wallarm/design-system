import type { ComponentProps } from 'react';

import { chartParts } from './chartParts';
import { useChartState } from './useChartState';

/** @experimental */
export type ChartLegendItemProps = ComponentProps<typeof chartParts.LegendItem>;

/**
 * A row's toggle (`aria-pressed`): a press hides or shows the row, hover and focus emphasize it.
 * With no children it reads the row's label; it carries the row's tone as `data-tone`.
 * @experimental
 */
export function ChartLegendItem({ children, ...props }: ChartLegendItemProps) {
  const row = useChartState(state => state.model.rows[state.model.rowIndex(props.row)]);
  return (
    <chartParts.LegendItem data-tone={row?.tone} {...props}>
      {children ?? row?.label ?? props.row}
    </chartParts.LegendItem>
  );
}
