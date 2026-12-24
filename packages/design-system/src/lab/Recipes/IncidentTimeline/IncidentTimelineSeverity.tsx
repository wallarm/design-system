import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { severityClasses } from './classes';

export interface IncidentTimelineSeverityProps extends ComponentProps<'span'> {
  severity: keyof typeof severityClasses;
}

export function IncidentTimelineSeverity({
  severity,
  className,
  ...props
}: IncidentTimelineSeverityProps) {
  const testId = useTestId('severity');
  return (
    <span
      data-slot='incident-timeline-severity'
      data-testid={testId}
      {...props}
      className={cn(severityClasses[severity], className)}
    />
  );
}
