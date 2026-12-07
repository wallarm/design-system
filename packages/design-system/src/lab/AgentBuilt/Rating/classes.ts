import { buttonBaseRecipe, buttonRecipe, cn } from '../../../recipes';

export const ratingClasses = 'inline-flex items-center gap-2';
export const starClasses = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: true,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  'group text-lg',
  'data-readonly:cursor-default data-readonly:before:hidden',
);
// Hollow under filled, so a star never relies on color alone. DS's Star icon is an outline
// with no filled twin, so both are text from one font and match in size.
export const starGlyphClasses = 'relative inline-block leading-[1] text-icon-secondary';
export const starFillClasses = cn(
  'absolute inset-y-0 start-0 w-0 overflow-hidden text-text-warning',
  'group-data-[state=on]:w-full group-data-[state=half]:w-1/2',
);
