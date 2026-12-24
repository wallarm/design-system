import { createContext, type Dispatch, type SetStateAction } from 'react';

import type { CartesianOptions } from '@wallarm-org/behaviors';

/** A bar or area mark inside the plot: the series it draws (null: every series). */
export interface DataChartMark {
  kind: 'bars' | 'area';
  series: readonly string[] | null;
}

/** What `DataChart` hands its plot and marks: how the series lay out, and which marks there are. */
export interface DataChartOptions {
  stacked?: boolean | 'diverging';
  x?: CartesianOptions['x'];
  y?: CartesianOptions['y'];
}

export interface DataChartContextValue extends DataChartOptions {
  /** The bar and area marks by id: the stack takes their series, the groups the bars'. */
  marks: Readonly<Record<string, DataChartMark>>;
  /** Sets the marks: `useDataChartMark` adds and removes its own. */
  setMarks?: Dispatch<SetStateAction<Readonly<Record<string, DataChartMark>>>>;
}

export const DataChartContext = createContext<DataChartContextValue>({ marks: {} });
