import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { barsClasses } from './classes';

export type IncidentTimelineBarsProps = ComponentProps<'div'>;

export function IncidentTimelineBars({ className, ...props }: IncidentTimelineBarsProps) {
  const testId = useTestId('bars');
  return (
    <div
      data-slot='incident-timeline-bars'
      data-testid={testId}
      {...props}
      className={cn(barsClasses, className)}
    />
  );
}
