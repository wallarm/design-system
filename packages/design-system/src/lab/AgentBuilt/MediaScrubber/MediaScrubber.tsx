import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { mediaScrubberClasses } from './classes';
import { MediaScrubberParts } from './parts';

export type MediaScrubberProps = ComponentProps<typeof MediaScrubberParts.Root>;

/** The seek bar itself (`role="slider"`): name it with `aria-label`. */
export function MediaScrubber({ className, ...props }: MediaScrubberProps) {
  return <MediaScrubberParts.Root {...props} className={cn(mediaScrubberClasses, className)} />;
}
