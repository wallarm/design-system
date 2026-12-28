import type { ComponentProps } from 'react';

import { TestIdProvider } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { rootClasses } from './classes';

export interface IncidentTimelineProps extends ComponentProps<'div'> {
  /** The base of every part's test id. */
  'data-testid'?: string;
}

export function IncidentTimeline({ className, ...props }: IncidentTimelineProps) {
  return (
    <TestIdProvider value={props['data-testid']}>
      <div data-slot='incident-timeline' {...props} className={cn(rootClasses, className)} />
    </TestIdProvider>
  );
}
