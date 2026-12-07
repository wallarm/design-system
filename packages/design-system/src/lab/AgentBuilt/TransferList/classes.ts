import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  listPanelClasses,
  menuItemIndicatorClasses,
  menuItemRecipe,
} from '../../../recipes';

export const transferListClasses = 'flex items-stretch gap-12';
// A fixed size, so neither list jumps in width or height as items move between them.
export const transferListListClasses = cn(
  listPanelClasses,
  'flex h-240 w-240 shrink-0 flex-col gap-1 overflow-y-auto p-8',
);
export const transferListOptionClasses = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'gap-8',
  // Disabled reads as secondary text, not half-faded, so it stays legible in the dark theme.
  'data-disabled:text-text-secondary data-disabled:opacity-100',
);
export const transferListOptionTextClasses = 'min-w-0 flex-1 truncate';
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
  // A move empties the selection while the button keeps focus: dim its icon, not the button, so
  // the focus ring stays visible on an idle button.
  'aria-disabled:cursor-not-allowed aria-disabled:before:hidden aria-disabled:[&_svg]:opacity-50',
);
