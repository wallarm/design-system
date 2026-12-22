import { useXAxisScale, useYAxisScale } from 'recharts';
import { type ChartModel, cartesian } from '@wallarm-org/behaviors';
import { useChartLayout, useChartState } from '@wallarm-org/behaviors/react';

export interface RechartsLayoutProps {
  /** The model the chart draws, the same the `DataChart` takes. */
  model: ChartModel;
}

/**
 * Hands a recharts chart's own scales to the enclosing `DataChart`, so its keys, pointer, tooltip
 * and agent work over what recharts drew. Render it inside the recharts chart, which sits at the
 * plot's corner: recharts' pixels are the plot's.
 */
export function RechartsLayout({ model }: RechartsLayoutProps) {
  const x = useXAxisScale();
  const y = useYAxisScale();
  const rows = useChartState((_, api) => api.visibleRows());
  const layout =
    x && y
      ? cartesian(model, {
          x: column => Number(x(model.columns[column]?.raw, { position: 'middle' })),
          y: value => Number(y(value)),
          visibleRows: rows,
        })
      : null;
  useChartLayout(layout);
  return null;
}
RechartsLayout.displayName = 'RechartsLayout';
