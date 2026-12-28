import type { ComponentProps } from 'react';

import { ChartRects, ChartRows } from '@wallarm-org/behaviors/react';

import { chartBarClasses, chartSeriesColor, cn } from '../../../recipes';
import { useDataChartMark } from './useDataChartMark';

export type DataChartBarsProps = Omit<ComponentProps<typeof ChartRects>, 'row'> & {
  /** The series to draw, by key. Default: every visible series. */
  series?: string | string[];
};

/**
 * Series as bars: stacked when the chart is `stacked`, else side by side in each column (with
 * the other bars of the chart). Each bar is a point a pointer move or a key outlines, on the bar
 * it hovers: the plot's layout slices the band, so drawing and hit-testing agree.
 */
export function DataChartBars({ series, className, ...props }: DataChartBarsProps) {
  useDataChartMark('bars', series);
  return (
    <ChartRows only={series}>
      {row => (
        <ChartRects
          key={row.key}
          row={row.key}
          {...props}
          className={cn(chartBarClasses, chartSeriesColor(row), className)}
        />
      )}
    </ChartRows>
  );
}
DataChartBars.displayName = 'DataChartBars';
