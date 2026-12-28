import type { FC } from 'react';

import { timeline } from '@wallarm-org/behaviors';
import { usePart } from '@wallarm-org/behaviors/react';

import { NumericBadge } from '../../../components/NumericBadge';
import type { TimelineIndicatorProps } from '../../../components/Timeline/TimelineIndicator';
import { useTestId } from '../../../utils/testId';

export type { TimelineIndicatorProps };

const marker = { decorative: false };

/**
 * The step number on the rail: the primitive's marker with `decorative={false}`, so screen readers
 * read the number as in DS (the primitive hides a marker by default), drawn by an outline
 * `NumericBadge` and keeping the DS `data-slot="timeline-indicator"`.
 */
export const TimelineIndicator: FC<TimelineIndicatorProps> = props => {
  const testId = useTestId('indicator');
  return usePart(
    timeline,
    'marker',
    marker,
    { asChild: true, children: <NumericBadge {...props} type='outline' data-testid={testId} /> },
    'div',
    'timeline-indicator',
  );
};

TimelineIndicator.displayName = 'TimelineIndicator';
