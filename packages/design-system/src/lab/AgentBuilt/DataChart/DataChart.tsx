import { type ComponentProps, useState } from 'react';
import type { ChartModel } from '@wallarm-org/behaviors';
import { ChartRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { dataChartClasses } from './classes';
import { DataChartContext, type DataChartMark, type DataChartOptions } from './DataChartContext';

export interface DataChartProps
  extends Omit<ComponentProps<typeof ChartRoot>, 'model' | 'label'>,
    DataChartOptions {
  /** The model: one call of a data utility (`rowsToSeries`, `pivotSeries`, `bucketByTime`, `rowsToMatrix`). */
  data: ChartModel;
  /** The chart's name. */
  label: string;
}

/**
 * The chart: its data, name and layout options (`stacked`, `x`, `y`), and the legend, plot and
 * tooltip inside it. A chart of several series reads a whole column as the keys walk; Up and Down
 * cross by value, climb a stack, or walk a heatmap's rows.
 */
export function DataChart({ data, stacked, x, y, className, ...props }: DataChartProps) {
  const series = data.shape === 'series';
  const [marks, setMarks] = useState<Readonly<Record<string, DataChartMark>>>({});
  return (
    <DataChartContext value={{ stacked, x, y, marks, setMarks }}>
      <ChartRoot
        model={data}
        readout={series && data.rows.length > 1 ? 'column' : 'point'}
        crossBy={!series ? 'order' : stacked ? 'reverse' : 'value'}
        positioning={{ placement: 'right-start', gutter: 12 }}
        {...props}
        className={cn(dataChartClasses, className)}
      />
    </DataChartContext>
  );
}
DataChart.displayName = 'DataChart';
