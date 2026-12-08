import { cn, focusRingClasses, listPanelClasses, menuItemRecipe } from '../../../recipes';

export const sortableListClasses = cn(
  listPanelClasses,
  'flex flex-col gap-1 p-8',
  // While a drag runs, rows don't react to the pointer: the row under it would read as the target,
  // and the row first pressed keeps its pressed fill after the items reorder.
  'data-dragging:[&_[role=option]:not([data-dragging])]:bg-transparent',
  // With a preview the dragged row stays in the list as the dashed slot it would drop into, and its
  // copy floats above the page.
  'data-preview:[&_[data-dragging]]:shadow-none',
  'data-preview:[&_[data-dragging]]:bg-bg-light-brand! data-preview:[&_[data-dragging]]:text-text-secondary',
  'data-preview:[&_[data-dragging]]:outline-1 data-preview:[&_[data-dragging]]:outline-dashed data-preview:[&_[data-dragging]]:-outline-offset-1 data-preview:[&_[data-dragging]]:outline-border-brand',
);

export const sortableListItemClasses = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  focusRingClasses,
  // A press anywhere drags the row, and a finger drags it rather than scrolling the page, as in UI SDK.
  'relative gap-8 select-none touch-none not-data-disabled:cursor-grab',
  // The fills below are `!`: the recipe's hover and pressed fills are translucent and more specific,
  // and the row under the pointer is hovered and pressed for the whole drag.
  // Picked up with the keyboard: a brand fill and outline.
  'data-moving:outline-1 data-moving:outline-solid data-moving:-outline-offset-1 data-moving:outline-border-brand data-moving:not-data-dragging:bg-bg-light-brand!',
  // Dragged without a preview, the row itself rides the pointer on an opaque raised surface:
  // `--drag-x` and `--drag-y` keep it under the pointer while the list reorders around it.
  'data-dragging:z-10 data-dragging:bg-bg-surface-2! data-dragging:shadow-lg data-dragging:[translate:var(--drag-x,0)_var(--drag-y,0)]',
  // The floating copy of a dragged row: a raised surface over the fill it copies inline; a ring, not a border, so the copied padding keeps the text in place.
  'data-drag-preview:bg-bg-surface-2! data-drag-preview:text-text-primary! data-drag-preview:shadow-lg data-drag-preview:ring-1 data-drag-preview:ring-border-primary-light',
  // Disabled reads as secondary text, not half-faded, so it stays legible in the dark theme.
  'data-[disabled]:cursor-not-allowed data-[disabled]:text-text-secondary data-[disabled]:opacity-100',
);

// The grip that shows a row drags; the row itself takes the press.
export const sortableListHandleClasses = 'inline-flex shrink-0 text-icon-secondary';
