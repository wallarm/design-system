import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  listPanelClasses,
  menuItemIndicatorClasses,
  menuItemRecipe,
} from '../../../recipes';

export const transferListClasses = 'flex items-stretch gap-12';
export const transferListListClasses = cn(
  listPanelClasses,
  'flex flex-col gap-1 p-8 overflow-y-auto max-h-320 min-w-200',
);
export const transferListOptionClasses = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'gap-8',
);
// The check shows selection by shape too, not only by fill.
export const transferListIndicatorClasses = cn(
  menuItemIndicatorClasses,
  'text-icon-secondary opacity-0 data-[state=checked]:opacity-100',
);
export const transferListActionsClasses = 'flex flex-col justify-center gap-8';
export const transferListMoveButtonClasses = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: true,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:before:hidden',
);
