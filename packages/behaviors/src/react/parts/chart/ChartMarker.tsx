import type { ComponentProps } from 'react';

import { chart } from '../../../primitives/chart/chartPrimitive';
import { usePart } from '../../createParts';
import { useTestId } from '../../testId';

/** @experimental */
export type ChartMarkerProps = ComponentProps<'circle'> & { 'data-testid'?: string };

/**
 * A dot on the active point while one is active, moved by the `--chart-x` and `--chart-y` the
 * chart paints: a pointer move renders nothing. Put it in `ChartSurface`, after the lines.
 * @experimental
 */
export function ChartMarker({ style, r = 4, ...props }: ChartMarkerProps) {
  const testId = useTestId('marker', props['data-testid']);
  return usePart(
    chart,
    'cursor',
    {},
    {
      cx: 0,
      cy: 0,
      r,
      pointerEvents: 'none',
      ...props,
      'data-testid': testId,
      style: { transform: 'translate(var(--chart-x), var(--chart-y))', ...style },
    },
    'circle',
    'chart-marker',
  );
}
