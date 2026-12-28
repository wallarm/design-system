import type { ComponentProps } from 'react';

import { chartParts } from './chartParts';
import { ChartTooltipItems } from './ChartTooltipItems';

/** @experimental */
export type ChartTooltipProps = ComponentProps<typeof chartParts.Tooltip>;

/**
 * The tooltip, placed on the active point while it shows (`aria-hidden`: the readout says the
 * same). With no children it fills itself with `ChartTooltipItems`.
 * @experimental
 */
export function ChartTooltip({ children, ...props }: ChartTooltipProps) {
  return <chartParts.Tooltip {...props}>{children ?? <ChartTooltipItems />}</chartParts.Tooltip>;
}
