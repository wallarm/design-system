import { createContext } from 'react';

/** The row `ChartRows` is rendering, for the `ChartCells` inside it. */
export const ChartRowContext = createContext<number | undefined>(undefined);
