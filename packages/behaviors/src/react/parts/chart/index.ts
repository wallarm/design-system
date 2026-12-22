import { chartParts } from './chartParts';

export { ChartCells, type ChartCellsProps } from './ChartCells';
export {
  type ChartFrame,
  type ChartLayoutBuilder,
  ChartPlot,
  type ChartPlotProps,
} from './ChartPlot';
export { type ChartRowInfo, ChartRows, type ChartRowsProps } from './ChartRows';
export { ChartTooltipItems, type ChartTooltipItemsProps } from './ChartTooltipItems';
export { useChartLayout } from './useChartLayout';
export { useChartState } from './useChartState';

/**
 * Unstyled Chart parts on the behaviors kernel; published from `./react` as `Chart<Part>`.
 * `ChartRoot` takes the chart's options (`model`, `hidden`, `onActiveChange`…). `ChartSeries` and
 * `ChartPoint` (attributes only, often `asChild` on an SVG element) carry a row's and a mark's
 * state as data attributes. `ChartCursor` shows while a point is active; `ChartTooltip` is placed
 * on it. `ChartLegend` groups `ChartLegendItem` toggles; `ChartEmpty` shows with no data or
 * while loading.
 * @experimental
 */
export const {
  Root: ChartRoot,
  Series: ChartSeries,
  Point: ChartPoint,
  Cursor: ChartCursor,
  Tooltip: ChartTooltip,
  Legend: ChartLegend,
  LegendItem: ChartLegendItem,
  Empty: ChartEmpty,
} = chartParts;
