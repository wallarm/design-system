import {
  cn,
  focusRingClasses,
  inputRecipe,
  sliderThumbClasses,
  sliderTrackClasses,
} from '../../../recipes';

export const colorPickerClasses = 'flex w-240 flex-col gap-12 data-disabled:opacity-50';

// The area paints the current hue, then white to the right's left and black to the bottom over it:
// colors no token holds, so they come from the root's CSS variables.
export const colorPickerAreaClasses = cn(
  'relative h-160 w-full touch-none rounded-8 select-none',
  'bg-(--color-picker-hue) bg-[image:linear-gradient(to_top,var(--color-picker-black),transparent),linear-gradient(to_right,var(--color-picker-white),transparent)]',
  'data-disabled:cursor-not-allowed',
);

// A round handle, the usual 2D one: the color it sits on, in a light ring that reads on any hue.
export const colorPickerAreaThumbClasses = cn(
  'absolute top-(--color-picker-y) left-(--color-picker-x) size-16 -translate-x-1/2 -translate-y-1/2 rounded-full',
  'border-2 border-bg-surface-1 bg-(--color-picker-solid) shadow-md ring-1 ring-border-primary',
  'cursor-grab data-dragging:cursor-grabbing data-disabled:cursor-not-allowed',
  focusRingClasses,
);

// No dimming of its own: the root's `data-disabled:opacity-50` covers it.
export const colorPickerSliderClasses =
  'relative flex h-16 w-full touch-none items-center select-none';
export const colorPickerSliderControlClasses = 'relative flex h-16 w-full items-center';

export const colorPickerHueTrackClasses = cn(
  sliderTrackClasses,
  'h-8 w-full bg-[image:var(--color-picker-hues)]',
);
export const colorPickerAlphaTrackClasses = cn(
  sliderTrackClasses,
  // Over a checkerboard, so the transparent end reads as transparent in either theme.
  'h-8 w-full bg-[image:linear-gradient(to_right,transparent,var(--color-picker-solid)),var(--color-picker-checker)] bg-size-[100%_100%,8px_8px]',
);

// The chosen color, alpha included, over the same checkerboard.
export const colorPickerSwatchClasses =
  'size-32 shrink-0 rounded-6 border border-border-primary bg-[image:linear-gradient(var(--color-picker-color),var(--color-picker-color)),var(--color-picker-checker)] bg-size-[100%_100%,8px_8px]';

export const colorPickerSliderThumbClasses = cn(
  sliderThumbClasses,
  focusRingClasses,
  'absolute left-(--slider-thumb-position) -translate-x-1/2',
);

export const colorPickerHexInputClasses = cn(
  inputRecipe({ size: 'medium', error: false }),
  'font-mono uppercase',
);
