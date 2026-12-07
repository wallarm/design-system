import { cn, focusRingClasses, tooltipRecipe } from '../../../recipes';

export const heatmapClasses = 'inline-flex flex-col gap-2';
export const rowClasses = 'flex gap-2';
export const cellClasses = cn(
  focusRingClasses,
  'size-12 shrink-0 cursor-pointer rounded-2 border-1 border-border-primary-light',
  // One fill in four strengths, as DS has no sequential scale: each level reads apart in either theme.
  'data-[level=0]:bg-bg-light-primary data-[level=1]:bg-bg-fill-success/25 data-[level=2]:bg-bg-fill-success/50',
  'data-[level=3]:bg-bg-fill-success/75 data-[level=4]:bg-bg-fill-success',
  // Selected reads by shape too: a thick dark edge, not only a color.
  'aria-selected:border-2 aria-selected:border-text-primary',
);
export const blankClasses = 'size-12 shrink-0';
export const tooltipClasses = cn(
  tooltipRecipe({ hasNonTextEnd: false }),
  // It jumps to the next day rather than gliding across the grid from the last one.
  'pointer-events-none whitespace-nowrap transition-none',
);
