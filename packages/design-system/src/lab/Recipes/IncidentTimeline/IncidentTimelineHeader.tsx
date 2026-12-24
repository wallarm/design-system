import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { headerClasses } from './classes';

export type IncidentTimelineHeaderProps = ComponentProps<'div'>;

export function IncidentTimelineHeader({ className, ...props }: IncidentTimelineHeaderProps) {
  const testId = useTestId('header');
  return (
    <div
      data-slot='incident-timeline-header'
      data-testid={testId}
      {...props}
      className={cn(headerClasses, className)}
    />
  );
}
