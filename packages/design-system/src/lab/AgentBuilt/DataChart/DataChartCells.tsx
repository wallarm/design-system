import type { ComponentProps } from 'react';

import { ChartRects, ChartRows } from '@wallarm-org/behaviors/react';

import { chartCellClasses, chartSeriesColor, cn } from '../../../recipes';

export type DataChartCellsProps = Omit<ComponentProps<typeof ChartRects>, 'row' | 'group'> & {
  /** The palette color the cells shade. Default `blue`. */
  tone?: string;
};

/** A heatmap's cells, a row each, shaded by value; the active one outlined. */
export function DataChartCells({ tone = 'blue', className, ...props }: DataChartCellsProps) {
  return (
    <ChartRows>
      {row => (
        <ChartRects
          key={row.key}
          row={row.key}
          rx={2}
          {...props}
          className={cn(chartCellClasses, chartSeriesColor({ index: 0, tone }), className)}
        />
      )}
    </ChartRows>
  );
}
DataChartCells.displayName = 'DataChartCells';
