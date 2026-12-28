import type { ComponentProps } from 'react';

import { ChartLine, ChartRows } from '@wallarm-org/behaviors/react';

import { chartLineClasses, chartSeriesColor, cn } from '../../../recipes';

export type DataChartLineProps = Omit<ComponentProps<typeof ChartLine>, 'row'> & {
  /** The series to draw, by key. Default: every visible series. */
  series?: string | string[];
};

/** Series as lines in their palette colors, broken at missing values, dimmed by the legend. */
export function DataChartLine({ series, className, ...props }: DataChartLineProps) {
  return (
    <ChartRows only={series}>
      {row => (
        <ChartLine
          key={row.key}
          row={row.key}
          {...props}
          className={cn(chartLineClasses, chartSeriesColor(row), className)}
        />
      )}
    </ChartRows>
  );
}
DataChartLine.displayName = 'DataChartLine';
