import type { ComponentProps } from 'react';

import { TestIdProvider, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { itemClasses } from './classes';

export interface IncidentTimelineItemProps extends ComponentProps<'li'> {
  /** The incident's key: keys its test id, the base of the parts inside. */
  value: number | string;
  'data-testid'?: string;
}

export function IncidentTimelineItem({ value, className, ...props }: IncidentTimelineItemProps) {
  const testId = useTestId(`item-${value}`, props['data-testid']);
  return (
    <TestIdProvider value={testId}>
      <li
        data-slot='incident-timeline-item'
        data-testid={testId}
        {...props}
        className={cn(itemClasses, className)}
      />
    </TestIdProvider>
  );
}
