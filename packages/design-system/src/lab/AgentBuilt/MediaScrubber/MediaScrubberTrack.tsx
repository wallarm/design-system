import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { mediaScrubberTrackClasses } from './classes';
import { MediaScrubberParts } from './parts';

export type MediaScrubberTrackProps = ComponentProps<typeof MediaScrubberParts.Track>;

export function MediaScrubberTrack({ className, ...props }: MediaScrubberTrackProps) {
  return (
    <MediaScrubberParts.Track {...props} className={cn(mediaScrubberTrackClasses, className)} />
  );
}
