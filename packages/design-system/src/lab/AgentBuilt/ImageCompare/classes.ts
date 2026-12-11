import { cn, focusRingClasses } from '../../../recipes';

export const imageCompareClasses =
  'relative block w-full overflow-hidden rounded-12 select-none touch-none data-disabled:opacity-50';
export const imageCompareControlClasses =
  'relative cursor-ew-resize data-disabled:cursor-not-allowed';
// The after image sits in flow and sizes the component; the before image covers it.
export const imageCompareAfterClasses = 'block [&>img]:block [&>img]:h-auto [&>img]:w-full';
export const imageCompareBeforeClasses = cn(
  'absolute inset-0 [clip-path:inset(0_calc(100%-var(--slider-range-end))_0_0)]',
  '[&>img]:size-full [&>img]:object-cover',
);
export const imageCompareHandleClasses = cn(
  focusRingClasses,
  'group absolute inset-y-0 left-(--slider-thumb-position) flex w-32 -translate-x-1/2 items-center justify-center',
  'focus-visible:ring-0',
  // The line is a surface with a strong outline, so it reads over light and dark images alike.
  'before:absolute before:inset-y-0 before:left-1/2 before:w-2 before:-translate-x-1/2 before:bg-bg-surface-1 before:ring-1 before:ring-border-strong-primary',
  'after:absolute after:size-32 after:rounded-full after:border after:border-border-primary-light after:bg-bg-surface-3 after:shadow-md',
  'focus-visible:after:ring-3 focus-visible:after:ring-focus-primary',
  '[&>svg]:relative [&>svg]:z-1 [&>svg]:size-16 [&>svg]:text-icon-secondary',
);
