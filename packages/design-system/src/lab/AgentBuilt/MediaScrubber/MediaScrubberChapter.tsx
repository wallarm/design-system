import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { mediaScrubberChapterClasses } from './classes';
import { MediaScrubberParts } from './parts';

export type MediaScrubberChapterProps = ComponentProps<typeof MediaScrubberParts.Chapter>;

/** A chapter mark: `start` in seconds, `label` read with the time. */
export function MediaScrubberChapter({ className, ...props }: MediaScrubberChapterProps) {
  const testId = useTestId(`chapter-${props.start}`);
  return (
    <MediaScrubberParts.Chapter
      data-testid={testId}
      {...props}
      className={cn(mediaScrubberChapterClasses, className)}
    />
  );
}
