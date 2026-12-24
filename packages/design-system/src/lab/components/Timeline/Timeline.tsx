import type { FC } from 'react';

import { TimelineRoot } from '@wallarm-org/behaviors/react';

import { timelineVariants } from '../../../components/Timeline/classes';
import type { TimelineProps } from '../../../components/Timeline/Timeline';
import { cn } from '../../../utils/cn';
import { TestIdProvider } from '../../../utils/testId';

export type { TimelineProps };

/**
 * The list of events, on the behaviors `timeline` primitive's root, rendered as the DS `<ol>`
 * (`role="list"` comes from the primitive, which DS restores by hand for Safari). The twin passes
 * `interactive={false}`: DS events take no focus and answer no keys, while the primitive's UI SDK
 * default is one tab stop with arrows between events.
 */
export const Timeline: FC<TimelineProps> = ({
  ref,
  className,
  children,
  'data-testid': testId,
  ...props
}) => (
  <TimelineRoot interactive={false} asChild>
    <ol {...props} ref={ref} data-testid={testId} className={cn(timelineVariants(), className)}>
      <TestIdProvider value={testId}>{children}</TestIdProvider>
    </ol>
  </TimelineRoot>
);

Timeline.displayName = 'Timeline';
