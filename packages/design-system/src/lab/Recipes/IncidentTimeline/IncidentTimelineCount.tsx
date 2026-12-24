import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { countClasses } from './classes';

export type IncidentTimelineCountProps = ComponentProps<'span'>;

export function IncidentTimelineCount({ className, ...props }: IncidentTimelineCountProps) {
  const testId = useTestId('count');
  return (
    <span
      data-slot='incident-timeline-count'
      data-testid={testId}
      {...props}
      className={cn(countClasses, className)}
    />
  );
}
