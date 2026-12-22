import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  menuItemRecipe,
  menuPanelClasses,
} from '../../../recipes';

export const radialMenuClasses = 'inline-flex';

export const radialMenuTriggerClasses = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  focusRingClasses,
  'touch-none',
);

// The ring is a menu panel drawn as a circle; its size comes from the radius (`--radial-size`).
export const radialMenuContentClasses = cn(
  menuPanelClasses,
  'fixed block min-w-0 p-0 rounded-full overflow-visible -translate-x-1/2 -translate-y-1/2',
  'size-(--radial-size) touch-none select-none',
);

export const radialMenuItemClasses = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'absolute -translate-x-1/2 -translate-y-1/2 w-96 flex-col justify-center gap-4 whitespace-nowrap text-center text-xs',
  'focus-visible:ring-3 focus-visible:ring-focus-primary',
);
