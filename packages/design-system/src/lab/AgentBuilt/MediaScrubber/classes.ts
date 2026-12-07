import {
  cn,
  sliderRangeClasses,
  sliderThumbClasses,
  sliderTrackClasses,
  tooltipRecipe,
} from '../../../recipes';

export const mediaScrubberClasses =
  'group relative flex h-16 w-full touch-none select-none items-center cursor-pointer outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50';
export const mediaScrubberTrackClasses = sliderTrackClasses;
export const mediaScrubberRangeClasses = cn(sliderRangeClasses, 'w-(--media-scrubber-progress)');
export const mediaScrubberThumbClasses = cn(
  sliderThumbClasses,
  // The bar holds focus, so the thumb shows it the way the recipe's focus-visible would.
  'absolute top-1/2 left-(--media-scrubber-progress) -translate-x-1/2 -translate-y-1/2 group-focus-visible:scale-110 group-focus-visible:shadow-md',
);
// A gap in the rail where a chapter starts.
export const mediaScrubberChapterClasses =
  'pointer-events-none absolute top-1/2 left-(--media-scrubber-chapter-position) h-4 w-2 -translate-x-1/2 -translate-y-1/2 bg-bg-surface-3 data-edge:hidden';
export const mediaScrubberPreviewClasses = cn(
  tooltipRecipe({ hasNonTextEnd: false }),
  'pointer-events-none absolute bottom-full left-(--media-scrubber-hover) mb-8 -translate-x-1/2 whitespace-nowrap',
);
