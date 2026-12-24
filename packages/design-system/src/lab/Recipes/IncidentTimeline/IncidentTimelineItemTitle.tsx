import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { itemTitleClasses } from './classes';

export type IncidentTimelineItemTitleProps = ComponentProps<'span'>;

export function IncidentTimelineItemTitle({ className, ...props }: IncidentTimelineItemTitleProps) {
  const testId = useTestId('title');
  return (
    <span
      data-slot='incident-timeline-item-title'
      data-testid={testId}
      {...props}
      className={cn(itemTitleClasses, className)}
    />
  );
}
