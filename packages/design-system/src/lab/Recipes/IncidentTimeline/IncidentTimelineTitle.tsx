import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { titleClasses } from './classes';

export type IncidentTimelineTitleProps = ComponentProps<'span'>;

export function IncidentTimelineTitle({ className, ...props }: IncidentTimelineTitleProps) {
  const testId = useTestId('title');
  return (
    <span
      data-slot='incident-timeline-title'
      data-testid={testId}
      {...props}
      className={cn(titleClasses, className)}
    />
  );
}
