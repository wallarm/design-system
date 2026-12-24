import { createContext } from 'react';

import type { ChartGeometry } from '../../../primitives/chart/chartLayout';

/**
 * The geometry `ChartPlot` built this render, for the marks inside it: null until the plot is
 * measured (or without `layout`), undefined outside a plot.
 */
export const ChartGeometryContext = createContext<ChartGeometry | null | undefined>(undefined);
