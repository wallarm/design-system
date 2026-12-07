import { cn, focusRingClasses, listPanelClasses, menuItemRecipe } from '../../../recipes';

export const sortableListClasses = cn(
  listPanelClasses,
  'flex flex-col gap-1 p-8',
  // While a drag runs, rows don't react to the pointer: the row under it would read as the target,
  // and the row first pressed keeps its pressed fill after the items reorder.
  'data-dragging:[&_[role=option]:not([data-dragging])]:bg-transparent',
  'data-dragging:[&_[role=option][data-dragging]]:bg-bg-light-brand',
);

export const sortableListItemClasses = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  focusRingClasses,
  'relative gap-8',
  // The dragged item stays in the list as the slot it would drop into; its preview floats above.
  'data-[dragging]:bg-bg-light-brand data-[dragging]:outline-1 data-[dragging]:outline-dashed data-[dragging]:-outline-offset-1 data-[dragging]:outline-border-brand data-[dragging]:text-text-secondary',
  // Disabled reads as secondary text, not half-faded, so it stays legible in the dark theme.
  'data-[disabled]:cursor-not-allowed data-[disabled]:text-text-secondary data-[disabled]:opacity-100',
);

export const sortableListHandleClasses = cn(
  'inline-flex shrink-0 cursor-grab touch-none text-icon-secondary',
  'data-[disabled]:cursor-not-allowed',
);

/**
 * The floating copy of a dragged item: a raised surface, a little larger than the row. Not the
 * popover surface: its enter animation would fade and shrink the copy as the drag starts.
 */
export const sortableListPreviewClasses =
  'rounded-8 border border-border-primary-light bg-bg-surface-2 text-text-primary shadow-lg scale-[1.02]';
