import type { ComponentProps, CSSProperties } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { barClasses } from './classes';

export interface IncidentTimelineBarProps extends ComponentProps<'div'> {
  /** The bar's key, as its hour: keys its test id. */
  value: number | string;
  /** Its height, as a percentage of the busiest bar's. */
  share: number;
  /** Inside the brushed range. */
  active?: boolean;
}

export function IncidentTimelineBar({
  value,
  share,
  active,
  className,
  style,
  ...props
}: IncidentTimelineBarProps) {
  const testId = useTestId(`bar-${value}`);
  const barStyle: CSSProperties & Record<`--${string}`, string> = {
    '--share': `${share}%`,
    ...style,
  };
  return (
    <div
      data-slot='incident-timeline-bar'
      data-testid={testId}
      data-active={active || undefined}
      {...props}
      className={cn(barClasses, className)}
      style={barStyle}
    />
  );
}
