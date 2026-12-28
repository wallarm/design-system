import type { FC } from 'react';

import { TimelineItem as TimelineItemPart } from '@wallarm-org/behaviors/react';

import { timelineItemVariants } from '../../../components/Timeline/classes';
import type { TimelineItemProps } from '../../../components/Timeline/TimelineItem';
import { cn } from '../../../utils/cn';
import { TestIdProvider, useTestId } from '../../../utils/testId';

export type { TimelineItemProps };

/**
 * One event: the primitive's item as the DS `<li>`. It adds `data-first`/`data-last`,
 * `data-orientation` and `--timeline-index`; DS keeps styling the last item with `:last-child`.
 */
export const TimelineItem: FC<TimelineItemProps> = ({ ref, className, children, ...props }) => {
  const testId = useTestId('item');
  return (
    <TimelineItemPart asChild>
      <li
        {...props}
        ref={ref}
        data-testid={testId}
        className={cn(timelineItemVariants(), className)}
      >
        <TestIdProvider value={testId}>{children}</TestIdProvider>
      </li>
    </TimelineItemPart>
  );
};

TimelineItem.displayName = 'TimelineItem';
