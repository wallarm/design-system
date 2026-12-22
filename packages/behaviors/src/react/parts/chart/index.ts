import { chartParts } from './chartParts';

export { ChartArea, type ChartAreaProps } from './ChartArea';
export { ChartAxis, type ChartAxisProps } from './ChartAxis';
export { ChartCells, type ChartCellsProps } from './ChartCells';
export { ChartCursor, type ChartCursorProps } from './ChartCursor';
export { ChartGrid, type ChartGridProps } from './ChartGrid';
export { ChartLegend, type ChartLegendProps } from './ChartLegend';
export { ChartLegendItem, type ChartLegendItemProps } from './ChartLegendItem';
export { ChartLine, type ChartLineProps } from './ChartLine';
export { ChartMarker, type ChartMarkerProps } from './ChartMarker';
export { ChartPlot, type ChartPlotProps } from './ChartPlot';
export { ChartRects, type ChartRectsProps } from './ChartRects';
export { type ChartRowInfo, ChartRows, type ChartRowsProps } from './ChartRows';
export { ChartSurface, type ChartSurfaceProps } from './ChartSurface';
export { ChartTooltip, type ChartTooltipProps } from './ChartTooltip';
export { ChartTooltipItems, type ChartTooltipItemsProps } from './ChartTooltipItems';
export { useChartGeometry } from './useChartGeometry';
export { useChartState } from './useChartState';

/**
 * Unstyled Chart parts on the behaviors kernel; published from `./react` as `Chart<Part>`.
 * `ChartRoot` takes the chart's options (`model`, `hidden`, `onActiveChange`…). `ChartSeries` and
 * `ChartPoint` (attributes only, `asChild` on an SVG element) carry a row's and a mark's state as
 * data attributes: the marks (`ChartLine`, `ChartArea`, `ChartRects`) render them, a mark of your
 * own does too. `ChartEmpty` shows with no data or while loading.
 * @experimental
 */
export const {
  Root: ChartRoot,
  Series: ChartSeries,
  Point: ChartPoint,
  Empty: ChartEmpty,
} = chartParts;
