import { buttonBaseRecipe, buttonRecipe, cardRecipe, cn } from '../../../recipes';

const iconButton = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: true,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

export const carouselClasses = 'grid grid-cols-[auto_1fr_auto] items-center gap-x-8 gap-y-12';
export const carouselViewportClasses = cn(
  cardRecipe({ color: 'primary', interactive: false, disabled: false }),
  'col-start-2 row-start-1 min-h-160',
);
export const carouselSlideClasses = 'flex h-full flex-col gap-8 p-16 text-text-primary';
export const carouselPreviousClasses = cn(iconButton, 'col-start-1 row-start-1');
export const carouselNextClasses = cn(iconButton, 'col-start-3 row-start-1');
export const carouselIndicatorsClasses =
  'col-start-2 row-start-2 flex items-center justify-center gap-4';
// The current dot is wider, so the state never relies on color alone.
export const carouselIndicatorClasses = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: true,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  "after:block after:h-8 after:w-8 after:rounded-full after:bg-border-primary after:content-['']",
  'data-[state=active]:after:w-16 data-[state=active]:after:bg-text-primary',
);
export const carouselRotationClasses = cn(iconButton, 'col-start-3 row-start-2 justify-self-end');
