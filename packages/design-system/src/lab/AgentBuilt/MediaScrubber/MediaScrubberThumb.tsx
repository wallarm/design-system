import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { mediaScrubberThumbClasses } from './classes';
import { MediaScrubberParts } from './parts';

export type MediaScrubberThumbProps = ComponentProps<typeof MediaScrubberParts.Thumb>;

export function MediaScrubberThumb({ className, ...props }: MediaScrubberThumbProps) {
  return (
    <MediaScrubberParts.Thumb {...props} className={cn(mediaScrubberThumbClasses, className)} />
  );
}
