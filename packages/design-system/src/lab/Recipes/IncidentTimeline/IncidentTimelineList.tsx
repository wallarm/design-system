import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { listClasses } from './classes';

export type IncidentTimelineListProps = ComponentProps<'ul'>;

export function IncidentTimelineList({ className, ...props }: IncidentTimelineListProps) {
  const testId = useTestId('list');
  return (
    <ul
      data-slot='incident-timeline-list'
      data-testid={testId}
      {...props}
      className={cn(listClasses, className)}
    />
  );
}
