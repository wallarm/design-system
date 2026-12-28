import {
  badgeRecipe,
  cn,
  fieldDescriptionClasses,
  fieldLabelClasses,
  inputRecipe,
  menuItemRecipe,
  menuPanelClasses,
  tagRecipe,
  textareaPaddingRecipe,
} from '../../../recipes';

export const rootClasses = 'flex max-w-640 flex-col gap-4';
export const labelClasses = fieldLabelClasses;
export const editorClasses = cn(
  inputRecipe({ error: false }),
  textareaPaddingRecipe({ size: 'default' }),
  'block h-auto min-h-40 w-full cursor-text leading-24',
  'data-empty:before:text-text-secondary data-empty:before:content-[attr(aria-placeholder)]',
);
export const tokenClasses = cn(
  tagRecipe({ disabled: false }),
  badgeRecipe({
    color: 'slate',
    type: 'secondary',
    textVariant: 'default',
    muted: false,
    size: 'medium',
  }),
  'mx-2 gap-2 align-middle data-selected:ring-3 data-selected:ring-focus-primary',
  'data-unresolved:ring-1 data-unresolved:ring-border-danger',
);
export const tokenRemoveClasses = 'inline-flex cursor-pointer';
export const menuClasses = cn(menuPanelClasses, 'max-h-240 w-240');
export const menuEmptyClasses = 'text-text-secondary not-empty:px-8 not-empty:py-6';
export const menuListClasses = 'flex flex-col';
// The list hides the items that don't match with `hidden`, which `flex` would override.
export const menuItemClasses = cn(menuItemRecipe({ variant: 'default' }), '[&[hidden]]:hidden');
export const queryClasses = fieldDescriptionClasses;
