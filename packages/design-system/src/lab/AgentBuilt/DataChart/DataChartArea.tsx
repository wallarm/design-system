import type { ComponentProps } from 'react';

import { ChartArea, ChartRows } from '@wallarm-org/behaviors/react';

import { chartAreaClasses, chartSeriesColor, cn } from '../../../recipes';
import { useDataChartMark } from './useDataChartMark';

export type DataChartAreaProps = Omit<ComponentProps<typeof ChartArea>, 'row'> & {
  /** The series to fill, by key. Default: every visible series. */
  series?: string | string[];
};

/** Series as light areas down to their baseline (0, or the series below in a stack). */
export function DataChartArea({ series, className, ...props }: DataChartAreaProps) {
  useDataChartMark('area', series);
  return (
    <ChartRows only={series}>
      {row => (
        <ChartArea
          key={row.key}
          row={row.key}
          {...props}
          className={cn(chartAreaClasses, chartSeriesColor(row), className)}
        />
      )}
    </ChartRows>
  );
}
DataChartArea.displayName = 'DataChartArea';
