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
  'fixed block min-w-0 -translate-x-1/2 -translate-y-1/2 overflow-visible rounded-full p-0',
  'size-(--radial-size) touch-none select-none',
);

export const radialMenuItemClasses = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'absolute w-96 -translate-x-1/2 -translate-y-1/2 flex-col justify-center gap-4 text-center text-xs whitespace-nowrap',
  'focus-visible:ring-3 focus-visible:ring-focus-primary',
);
