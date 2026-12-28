import type { ComponentProps } from 'react';

import { ChartLegend, ChartRows } from '@wallarm-org/behaviors/react';

import { chartLegendClasses, cn } from '../../../recipes';
import { DataChartLegendItem } from './DataChartLegendItem';

export type DataChartLegendProps = ComponentProps<typeof ChartLegend>;

/** The legend: a toggle a series, named "Series" unless you name it. Children replace the items. */
export function DataChartLegend({ className, children, ...props }: DataChartLegendProps) {
  return (
    <ChartLegend {...props} className={cn(chartLegendClasses, className)}>
      {children ?? (
        <ChartRows all>{row => <DataChartLegendItem key={row.key} row={row.key} />}</ChartRows>
      )}
    </ChartLegend>
  );
}
DataChartLegend.displayName = 'DataChartLegend';
