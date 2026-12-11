import {
  backdropClasses,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  dialogPanelClasses,
  dialogPositionerClasses,
  drawerPanelRecipe,
  drawerPositionerRecipe,
  focusRingClasses,
} from '../../../recipes';

export const lightboxClasses = 'flex flex-wrap gap-8';
export const thumbnailClasses = cn(
  focusRingClasses,
  'size-96 cursor-pointer overflow-hidden rounded-8 border border-border-primary bg-bg-light-primary',
  'transition-[border-color,box-shadow] hover:border-border-strong-primary',
  '[&>img]:size-full [&>img]:object-cover',
);
export const backdropClassName = backdropClasses;
export const positionerClasses = cn(
  drawerPositionerRecipe({ isResizing: false }),
  dialogPositionerClasses,
);
export const contentClasses = cn(
  drawerPanelRecipe({ isResizing: false }),
  dialogPanelClasses,
  'w-auto max-w-960',
);
export const viewerClasses = 'relative flex flex-col items-center gap-12 p-16';
export const imageClasses = 'max-h-640 max-w-full rounded-8 object-contain';
export const captionClasses = 'text-sm font-medium leading-20 text-text-primary';
export const counterClasses =
  'min-w-64 text-center text-xs leading-16 text-text-secondary tabular-nums';
export const controlsClasses = 'flex items-center gap-8';
export const navClasses = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: true,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
export const closeClasses = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: true,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  'self-end',
);
