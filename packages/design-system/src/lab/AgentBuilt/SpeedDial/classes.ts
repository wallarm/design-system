import { buttonBaseRecipe, buttonRecipe, cn, focusRingClasses } from '../../../recipes';

export const speedDialClasses = 'relative inline-flex items-center gap-8';
export const speedDialTriggerClasses = cn(
  buttonBaseRecipe({ size: 'large', iconOnly: true, fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
  focusRingClasses,
  'rounded-full [&_svg]:transition-transform data-[state=open]:[&_svg]:rotate-45',
);
export const speedDialActionsClasses = cn(
  'flex items-center gap-8',
  'motion-sheet [--motion-sheet-opacity:0] [--motion-sheet-x:-8px]',
  '[--motion-sheet-enter:var(--transition-duration-popup)] [--motion-sheet-exit:var(--transition-duration-popup-exit)]',
);
export const speedDialActionClasses = cn(
  buttonBaseRecipe({ size: 'medium', iconOnly: false, fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  focusRingClasses,
  'rounded-full',
);
