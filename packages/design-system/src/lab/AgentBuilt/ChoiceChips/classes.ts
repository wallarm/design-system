import { badgeRecipe, buttonBaseRecipe, buttonRecipe, cn } from '../../../recipes';

export const choiceChipsClasses = 'flex flex-wrap items-center gap-6';

export const choiceChipsChipClasses = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: false,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'rounded-full data-[state=on]:border-border-brand data-[state=on]:bg-bg-light-brand data-[state=on]:text-text-brand',
);

export const choiceChipsCheckClasses = 'text-icon-secondary';

export const choiceChipsCountClasses = badgeRecipe({
  variant: 'default',
  size: 'small',
  isIconOnly: false,
  type: 'secondary',
  color: 'slate',
  muted: false,
  textVariant: 'default',
  isClickable: false,
});

export const choiceChipsClearClasses = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: false,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
