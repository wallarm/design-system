import { useXAxisScale, useYAxisScale } from 'recharts';
import { cartesian } from '@wallarm-org/behaviors';
import { useChartLayout, useChartState } from '@wallarm-org/behaviors/react';

/**
 * Hands a recharts chart's own scales to the enclosing `DataChart`, so its keys, pointer, tooltip
 * and agent work over what recharts drew. Render it inside the recharts chart, which sits at the
 * plot's corner: recharts' pixels are the plot's. Proven for a non-stacked line chart (x by
 * `column.raw`, y by value); stacked or bar charts need recharts' stack offsets, not covered yet.
 */
export function RechartsLayout() {
  const x = useXAxisScale();
  const y = useYAxisScale();
  const model = useChartState(state => state.model);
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
