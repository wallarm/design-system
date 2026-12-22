import { type ComponentProps, use } from 'react';
import { ChartRects, ChartRows } from '@wallarm-org/behaviors/react';
import { chartBarClasses, chartSeriesColor, cn } from '../../../recipes';
import { DataChartContext } from './DataChartContext';

export type DataChartBarsProps = Omit<ComponentProps<typeof ChartRects>, 'row' | 'group'> & {
  /** The series to draw, by key. Default: every visible series. */
  series?: string | string[];
};

/**
 * Series as bars: stacked when the chart is `stacked`, else side by side in each column. Each bar
 * is a point a pointer move or a key outlines.
 */
export function DataChartBars({ series, className, ...props }: DataChartBarsProps) {
  const stacked = !!use(DataChartContext).stacked;
  return (
    <ChartRows only={series}>
      {(row, i, rows) => (
        <ChartRects
          key={row.key}
          row={row.key}
          group={stacked || rows.length < 2 ? undefined : { index: i, count: rows.length }}
          {...props}
          className={cn(chartBarClasses, chartSeriesColor(row), className)}
        />
      )}
    </ChartRows>
  );
}
DataChartBars.displayName = 'DataChartBars';
