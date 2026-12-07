import {
  cn,
  focusRingClasses,
  sliderRangeClasses,
  sliderThumbClasses,
  sliderTrackClasses,
} from '../../../recipes';

export const thresholdSliderClasses =
  'flex w-full touch-none select-none items-center data-disabled:opacity-50';
export const thresholdSliderControlClasses = 'relative flex h-20 w-full items-center';
// The track is the normal segment, the range the warning one, its ::after the critical one (clipped by the track).
export const thresholdSliderTrackClasses = cn(sliderTrackClasses, 'bg-bg-fill-success');
export const thresholdSliderRangeClasses = cn(
  sliderRangeClasses,
  'absolute inset-y-0 left-(--slider-range-start) w-[calc(var(--slider-range-end)-var(--slider-range-start))] rounded-none bg-bg-fill-warning',
  "after:absolute after:inset-y-0 after:left-full after:w-screen after:bg-bg-fill-danger after:content-['']",
);
export const thresholdSliderThumbClasses = cn(
  sliderThumbClasses,
  focusRingClasses,
  'absolute top-1/2 left-(--slider-thumb-position) -translate-x-1/2 -translate-y-1/2',
  'data-[index=0]:border-bg-fill-warning data-[index=1]:border-bg-fill-danger',
);
