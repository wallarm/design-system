import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { timeClasses } from './classes';

export type IncidentTimelineTimeProps = ComponentProps<'span'>;

export function IncidentTimelineTime({ className, ...props }: IncidentTimelineTimeProps) {
  const testId = useTestId('time');
  return (
    <span
      data-slot='incident-timeline-time'
      data-testid={testId}
      {...props}
      className={cn(timeClasses, className)}
    />
  );
}
