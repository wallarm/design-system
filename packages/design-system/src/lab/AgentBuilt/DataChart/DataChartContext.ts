import { createContext } from 'react';
import type { CartesianOptions } from '@wallarm-org/behaviors';

/** What `DataChart` hands its plot and marks: how the series lay out. */
export interface DataChartOptions {
  stacked?: boolean | 'diverging';
  x?: CartesianOptions['x'];
  y?: CartesianOptions['y'];
}

export const DataChartContext = createContext<DataChartOptions>({});
