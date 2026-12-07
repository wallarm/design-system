import {
  cn,
  focusRingClasses,
  menuItemIndicatorClasses,
  menuItemRecipe,
  menuPanelClasses,
  separatorRecipe,
} from '../../../recipes';

export const areaClasses = cn(focusRingClasses, 'rounded-8');
export const contentClasses = menuPanelClasses;
export const itemClasses = menuItemRecipe({ variant: 'default', inset: false });
// The indicator recipe sets `display`, which beats the part's `hidden`: hide it with opacity.
export const indicatorClasses = cn(menuItemIndicatorClasses, 'not-data-[state=checked]:opacity-0');
export const subTriggerClasses = cn(itemClasses, '[&>svg:last-child]:ml-auto');
export const separatorClasses = separatorRecipe({ orientation: 'horizontal', spacing: 4 });
