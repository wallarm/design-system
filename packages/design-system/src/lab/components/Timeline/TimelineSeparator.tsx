import type { FC } from 'react';

import { timelineSeparatorVariants } from '../../../components/Timeline/classes';
import type { TimelineSeparatorProps } from '../../../components/Timeline/TimelineSeparator';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { Separator } from '../Separator';

export type { TimelineSeparatorProps };

/**
 * The line to the next event: the lab Separator (behaviors `separator`), vertical and decorative
 * by default as in DS. Not the timeline's connector part, which is always hidden: DS exposes the
 * line with `decorative={false}`.
 */
export const TimelineSeparator: FC<TimelineSeparatorProps> = ({ className, ...props }) => {
  const testId = useTestId('separator');
  return (
    <Separator
      {...props}
      orientation='vertical'
      data-slot='timeline-separator'
      data-testid={testId}
      className={cn(timelineSeparatorVariants(), className)}
    />
  );
};

TimelineSeparator.displayName = 'TimelineSeparator';
