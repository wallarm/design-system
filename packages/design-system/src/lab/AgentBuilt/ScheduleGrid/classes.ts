import { cn, focusRingClasses, listPanelClasses } from '../../../recipes';

// A narrow page scrolls the week sideways rather than squeezing 24 hours.
export const scheduleGridClasses = cn(
  listPanelClasses,
  'flex flex-col gap-2 p-8 select-none touch-none overflow-x-auto data-disabled:opacity-50',
);
export const scheduleGridRowClasses = 'flex items-center gap-2';
export const scheduleGridColumnHeaderClasses =
  'flex-1 min-w-16 text-center text-xs text-text-secondary leading-16 first:w-48 first:flex-none first:min-w-48';
export const scheduleGridRowHeaderClasses = 'w-48 shrink-0 text-xs font-medium text-text-secondary';
export const scheduleGridCellClasses = cn(
  focusRingClasses,
  'h-24 min-w-16 flex-1 rounded-4 border border-border-primary-light bg-bg-surface-1 cursor-pointer',
  'data-[state=off]:not-data-[preview]:hover:bg-states-primary-hover',
  // On is a solid fill, off an outline only, so the state never rests on hue alone.
  'data-[state=on]:overlay data-[state=on]:border-border-brand data-[state=on]:bg-bg-fill-brand data-[state=on]:not-data-[preview]:hover:overlay-states-on-fill-hover',
  // The preview is dashed: half the brand fill where a slot turns on, a neutral outline where it
  // turns off, so the two never look alike in either theme.
  'data-[preview=on]:border-dashed data-[preview=on]:border-border-brand data-[preview=on]:bg-bg-fill-brand/50',
  'data-[preview=off]:data-[state=on]:border-dashed data-[preview=off]:data-[state=on]:border-border-strong-primary data-[preview=off]:data-[state=on]:bg-bg-surface-1',
  'data-[state=on]:focus-visible:ring-focus-brand aria-disabled:cursor-not-allowed',
);
