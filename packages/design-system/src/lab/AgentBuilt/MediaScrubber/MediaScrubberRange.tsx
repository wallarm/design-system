import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { mediaScrubberRangeClasses } from './classes';
import { MediaScrubberParts } from './parts';

export type MediaScrubberRangeProps = ComponentProps<typeof MediaScrubberParts.Range>;

export function MediaScrubberRange({ className, ...props }: MediaScrubberRangeProps) {
  return (
    <MediaScrubberParts.Range {...props} className={cn(mediaScrubberRangeClasses, className)} />
  );
}
