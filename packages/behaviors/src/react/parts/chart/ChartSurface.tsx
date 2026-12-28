import type { ComponentProps } from 'react';

import { useTestId } from '../../testId';
import { useChartGeometry } from './useChartGeometry';

/** @experimental */
export type ChartSurfaceProps = ComponentProps<'svg'> & { 'data-testid'?: string };

/**
 * The drawing: an `aria-hidden` svg the size of the plot (the readout speaks for it), holding the
 * marks. Nothing until the plot is measured. Fill the plot with it (`position: absolute; inset: 0`).
 * @experimental
 */
export function ChartSurface({ children, ...props }: ChartSurfaceProps) {
  const geometry = useChartGeometry();
  const testId = useTestId('surface', props['data-testid']);
  if (!geometry) return null;
  return (
    <svg
      width={geometry.width}
      height={geometry.height}
      overflow='visible'
      {...props}
      aria-hidden='true'
      focusable='false'
      data-slot='chart-surface'
      data-testid={testId}
    >
      {children}
    </svg>
  );
}
