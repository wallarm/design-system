import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { mediaScrubberPreviewClasses } from './classes';
import { chapterAt, formatTime } from './mediaScrubberPrimitive';
import { MediaScrubberParts } from './parts';

export type MediaScrubberPreviewProps = ComponentProps<typeof MediaScrubberParts.Preview>;

/** The time under the pointer, and its chapter. Children replace the text. */
export function MediaScrubberPreview({ className, children, ...props }: MediaScrubberPreviewProps) {
  const text = MediaScrubberParts.useRoot(state => {
    if (state.hover === null) return '';
    const chapter = chapterAt(state.chapters, state.hover);
    return chapter ? `${formatTime(state.hover)} · ${chapter.label}` : formatTime(state.hover);
  });
  return (
    <MediaScrubberParts.Preview {...props} className={cn(mediaScrubberPreviewClasses, className)}>
      {children ?? text}
    </MediaScrubberParts.Preview>
  );
}
