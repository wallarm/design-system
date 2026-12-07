import {
  badgeRecipe,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  surfaceClasses,
} from '../../../recipes';
import type { BadgeColor } from './swatchPickerPrimitive';

const fill = (color: BadgeColor) =>
  badgeRecipe({
    type: 'solid',
    color,
    muted: false,
    size: 'medium',
    variant: 'default',
    isIconOnly: true,
    textVariant: 'default',
    isClickable: false,
  });

/** Each color's solid badge fill; the strings come from the DS dist, which the theme scans. */
export const swatchFill = Object.fromEntries(
  (
    [
      'slate',
      'red',
      'w-orange',
      'amber',
      'yellow',
      'lime',
      'green',
      'emerald',
      'teal',
      'cyan',
      'sky',
      'blue',
      'indigo',
      'violet',
      'fuchsia',
      'pink',
      'rose',
      'gray',
      'zinc',
      'neutral',
      'stone',
    ] as const
  ).map(color => [color, fill(color)]),
) as Record<BadgeColor, string>;

export const swatchPickerClasses = 'inline-flex';
export const triggerClasses = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  focusRingClasses,
  'gap-8',
);
export const triggerSwatchClasses =
  'size-16 shrink-0 rounded-full border border-border-primary p-0';
export const emptySwatchClasses = 'bg-bg-light-primary';
export const valueTextClasses = 'text-text-primary';
export const contentClasses = cn(surfaceClasses, 'outline-none');
export const gridClasses = 'flex flex-col gap-4';
export const rowClasses = 'flex gap-4';
// Hover and keyboard focus lift the swatch, as DS's Slider thumb does: a ring alone is faint
// against a saturated fill.
export const swatchClasses = cn(
  focusRingClasses,
  'size-24 cursor-pointer rounded-8 transition-[transform,box-shadow]',
  'hover:scale-110 hover:shadow-md focus-visible:scale-110 focus-visible:shadow-md',
  '[&_svg]:opacity-0 aria-selected:[&_svg]:opacity-100',
);
