import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  inputRecipe,
} from '../../../recipes';

export const inlineEditClasses = 'inline-flex min-w-0 max-w-full';
export const inlineEditPreviewClasses = cn(
  buttonBaseRecipe({ size: 'inline-edit', iconOnly: false, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  focusRingClasses,
  'justify-start truncate',
  'data-placeholder:text-text-secondary',
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:before:hidden aria-disabled:bg-transparent!',
);
export const inlineEditInputClasses = cn(
  inputRecipe({ size: 'inline-edit', error: false }),
  'min-w-0',
);
