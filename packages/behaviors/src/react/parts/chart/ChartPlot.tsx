import type { ComponentProps, ReactNode } from 'react';
import { useLayoutEffect } from 'react';
import type { ChartModel } from '../../../collections/chartModel';
import type { ChartLayout } from '../../../primitives/chart/chartLayout';
import { chart } from '../../../primitives/chart/chartPrimitive';
import { useNearest } from '../../createParts';
import { chartParts } from './chartParts';
import { useChartState } from './useChartState';

const PlotPart = chartParts.Plot;

/**
 * What a `ChartPlot` render function gets: the measured size and the layout it built.
 * @experimental
 */
export interface ChartFrame<L extends ChartLayout> {
  width: number;
  height: number;
  layout: L;
}

/**
 * Builds a plot's geometry from its measured size, the model and the visible rows; declare it as a
 * named function and pass it to `ChartPlot`'s `layout`.
 * @experimental
 */
export type ChartLayoutBuilder<L extends ChartLayout> = (
  size: { width: number; height: number },
  model: ChartModel,
  rows: readonly number[],
) => L;

/** @experimental */
export type ChartPlotProps<L extends ChartLayout> = Omit<
  ComponentProps<typeof PlotPart>,
  'children'
> & {
  /**
   * Builds the geometry from the plot's measured size, the model and the visible rows: `cartesian`
   * or `cells` over our scales. Whatever else it returns (the scales) reaches the render function,
   * so the drawing and the hit-test share one source.
   */
  layout?: ChartLayoutBuilder<L>;
  /**
   * The drawing: a render function of the frame (once measured; `frame.layout` is null without
   * `layout`), or plain nodes.
   */
  children?: ReactNode | ((frame: ChartFrame<L>) => ReactNode);
};

/**
 * The plot: the chart's one tab stop (`grid`, `listbox`, or `img` when empty) and pointer surface.
 * It measures itself, builds its `layout`, hands it to the chart and renders the drawing, the
 * active cell screen readers hear and the hidden summary and key help.
 * @experimental
 */
export function ChartPlot<L extends ChartLayout = ChartLayout>({
  layout,
  children,
  ...props
}: ChartPlotProps<L>) {
  const api = useNearest(chart)?.api;
  const size = useChartState(state => state.size);
  const model = useChartState(state => state.model);
  const rows = useChartState((_, chartApi) => chartApi.visibleRows());
  const summary = useChartState((state, chartApi) => chartApi.summary(state));
  const help = useChartState((state, chartApi) => chartApi.keyHelp(state));
  const built = layout && size ? layout(size, model, rows) : null;
  useLayoutEffect(() => {
    if (layout) api?.setLayout(built);
  }, [api, layout, built]);
  // Without `layout` (a renderer that hands it in through `useChartLayout`), `frame.layout` is null.
  const drawing =
    typeof children === 'function'
      ? size && (built || !layout)
        ? children({ width: size.width, height: size.height, layout: built as L })
        : null
      : children;
  return (
    <PlotPart {...props}>
      {drawing}
      <chartParts.ReadoutRow>
        <chartParts.Readout />
      </chartParts.ReadoutRow>
      <chartParts.Summary>{summary}</chartParts.Summary>
      <chartParts.Help>{help}</chartParts.Help>
    </PlotPart>
  );
}
