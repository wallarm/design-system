import { cn, focusRingClasses, listPanelClasses, menuItemRecipe } from '../../../recipes';

export const sortableListClasses = cn(listPanelClasses, 'flex flex-col gap-1 p-8');

export const sortableListItemClasses = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  focusRingClasses,
  'relative gap-8',
  'data-[dragging]:opacity-50',
  'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
  // The drop line sits inside the row's box, on `::after`: the recipe's hover fill is `::before`.
  "data-[drop]:after:absolute data-[drop]:after:inset-x-0 data-[drop]:after:h-2 data-[drop]:after:rounded-full data-[drop]:after:bg-border-brand data-[drop]:after:content-['']",
  'data-[drop=before]:after:top-0 data-[drop=after]:after:bottom-0',
);

export const sortableListHandleClasses = cn(
  'inline-flex shrink-0 cursor-grab touch-none text-icon-secondary',
  'data-[disabled]:cursor-not-allowed',
);
