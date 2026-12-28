import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { scaleClasses } from './classes';

export type IncidentTimelineScaleProps = ComponentProps<'div'>;

export function IncidentTimelineScale({ className, ...props }: IncidentTimelineScaleProps) {
  const testId = useTestId('scale');
  return (
    <div
      data-slot='incident-timeline-scale'
      data-testid={testId}
      {...props}
      className={cn(scaleClasses, className)}
    />
  );
}
