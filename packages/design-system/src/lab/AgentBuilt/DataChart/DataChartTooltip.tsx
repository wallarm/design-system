import type { ComponentProps } from 'react';

import { ChartTooltip, ChartTooltipItems } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { tooltipClasses } from './classes';
import { DataChartTooltipRow } from './DataChartTooltipRow';
import { DataChartTooltipTitle } from './DataChartTooltipTitle';

export type DataChartTooltipProps = ComponentProps<typeof ChartTooltip>;

/**
 * The DS hover card on the active point (`aria-hidden`: the readout says the same). With no
 * children it shows the point's x and a row a series; children replace them.
 */
export function DataChartTooltip({ children, className, ...props }: DataChartTooltipProps) {
  return (
    <ChartTooltip {...props} className={cn(tooltipClasses, className)}>
      {children ?? (
        <>
          <DataChartTooltipTitle />
          <ChartTooltipItems>
            {point => <DataChartTooltipRow key={point.pointKey} point={point} />}
          </ChartTooltipItems>
        </>
      )}
    </ChartTooltip>
  );
}
DataChartTooltip.displayName = 'DataChartTooltip';
