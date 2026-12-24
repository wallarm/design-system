import type { ComponentProps } from 'react';

import { ChartTooltip, ChartTooltipItems, useTestId } from '@wallarm-org/behaviors/react';

import { chartTooltipRowClasses, cn } from '../../../recipes';
import { tooltipClasses } from './classes';

export type IncidentLanesTooltipProps = ComponentProps<typeof ChartTooltip>;

/** The DS hover card on the active incident: its service and start, and its duration. */
export function IncidentLanesTooltip({ children, className, ...props }: IncidentLanesTooltipProps) {
  const rowTestId = useTestId('tooltip-row');
  return (
    <ChartTooltip {...props} className={cn(tooltipClasses, className)}>
      {children ?? (
        <ChartTooltipItems>
          {point => (
            <div
              key={point.pointKey}
              data-testid={rowTestId}
              className={cn(chartTooltipRowClasses, 'pl-0')}
            >
              <span className='min-w-0 truncate'>
                {point.rowLabel} · {point.xLabel}
              </span>
              <span className='ml-auto shrink-0 font-medium'>{point.valueText}</span>
            </div>
          )}
        </ChartTooltipItems>
      )}
    </ChartTooltip>
  );
}
IncidentLanesTooltip.displayName = 'IncidentLanesTooltip';
