import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { thumbsClasses } from './classes';

export type IncidentTimelineThumbsProps = ComponentProps<'div'>;

export function IncidentTimelineThumbs({ className, ...props }: IncidentTimelineThumbsProps) {
  const testId = useTestId('thumbs');
  return (
    <div
      data-slot='incident-timeline-thumbs'
      data-testid={testId}
      {...props}
      className={cn(thumbsClasses, className)}
    />
  );
}
