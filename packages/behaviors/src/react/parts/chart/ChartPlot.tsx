import type { ComponentProps } from 'react';
import { useLayoutEffect } from 'react';

import type { ChartGeometryBuilder } from '../../../primitives/chart/chartLayout';
import { chart } from '../../../primitives/chart/chartPrimitive';
import { useNearest } from '../../createParts';
import { ChartGeometryContext } from './ChartGeometryContext';
import { chartParts } from './chartParts';
import { useChartState } from './useChartState';

const PlotPart = chartParts.Plot;

/** @experimental */
export type ChartPlotProps = ComponentProps<typeof PlotPart> & {
  /**
   * Builds the geometry from the model, the plot's measured size and the visible rows:
   * `cartesianLayout`, `matrixLayout` or one of your own. The marks inside draw from it and the
   * chart's pointer and tooltip read it, so the drawing and the hit-test share one source.
   */
  layout?: ChartGeometryBuilder;
};

/**
 * The plot: the chart's one tab stop (`grid`, `listbox`, or `img` when empty) and pointer surface.
 * It measures itself, builds its `layout` and hands the geometry to the marks inside
 * (`ChartSurface` and its children) in the same render, and renders the active cell screen
 * readers hear and the hidden summary and key help.
 * @experimental
 */
export function ChartPlot({ layout, children, ...props }: ChartPlotProps) {
  const api = useNearest(chart)?.api;
  const size = useChartState(state => state.size);
  const model = useChartState(state => state.model);
  const rows = useChartState((_, chartApi) => chartApi.visibleRows());
  const summary = useChartState((state, chartApi) => chartApi.summary(state));
  const help = useChartState((state, chartApi) => chartApi.keyHelp(state));
  const geometry = layout && size ? layout(model, size, rows) : null;
  // The store's copy is what the pointer and the tooltip read: the same object the marks drew.
  useLayoutEffect(() => {
    if (layout) api?.setLayout(geometry);
  }, [api, layout, geometry]);
  return (
    <PlotPart {...props}>
      <ChartGeometryContext value={geometry}>{children}</ChartGeometryContext>
      <chartParts.ReadoutRow>
        <chartParts.Readout />
      </chartParts.ReadoutRow>
      <chartParts.Summary>{summary}</chartParts.Summary>
      <chartParts.Help>{help}</chartParts.Help>
    </PlotPart>
  );
}
