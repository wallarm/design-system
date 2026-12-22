import { cn, focusRingClasses, sliderRangeClasses, sliderTrackClasses } from '../../../recipes';

// Geometry: an 80px dial (78px inside its border, center at 39px); ticks and the
// indicator rotate around that center through the angle variables the parts write, the
// indicator near the rim so a value label like "350/min" stays clear of it.
export const knobClasses = cn(
  'relative inline-block size-80 shrink-0 select-none touch-none rounded-full border border-border-primary bg-bg-surface-3 shadow-sm',
  'cursor-grab data-dragging:cursor-grabbing data-dragging:shadow-md',
  focusRingClasses,
  'data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50',
);
export const knobTickClasses = cn(
  sliderTrackClasses,
  // Off ticks take a strong neutral: the track's own fill is too faint for a scale.
  'absolute left-1/2 top-2 h-6 w-2 -ml-1 grow-0 rounded-full origin-[1px_37px] rotate-(--knob-tick-angle) bg-border-strong-primary',
  'data-[state=on]:bg-bg-fill-brand',
);
export const knobIndicatorClasses = cn(
  sliderRangeClasses,
  'absolute left-1/2 top-6 h-6 w-6 -ml-3 rounded-full origin-[3px_33px] rotate-(--knob-angle)',
);
export const knobValueClasses =
  'absolute inset-0 flex items-center justify-center text-xs font-medium tabular-nums text-text-primary';
