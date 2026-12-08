import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  listPanelClasses,
  menuItemIndicatorClasses,
  menuItemRecipe,
} from '../../../recipes';

export const transferListClasses = 'flex items-stretch gap-12';
// A fixed size, so neither list jumps in width or height as items move between them.
export const transferListListClasses = cn(
  listPanelClasses,
  'flex h-240 w-240 shrink-0 flex-col gap-1 overflow-y-auto p-8 transition-colors',
  // The list a pointer drag would drop into.
  'data-[drop-target]:border-border-strong-brand data-[drop-target]:bg-bg-light-primary',
);
export const transferListOptionClasses = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  focusRingClasses,
  'group shrink-0 cursor-grab touch-none gap-8',
  'aria-selected:bg-states-primary-hover',
  // Disabled reads as secondary text, not half-faded, so it stays legible in the dark theme.
  'data-disabled:text-text-secondary data-disabled:opacity-100',
  // Picked up from the keyboard: lifted, outlined in brand.
  'data-moving:bg-bg-light-brand data-moving:ring-2 data-moving:ring-border-strong-brand',
  // A pointer drag leaves a dashed slot where the item would drop; its copy follows the pointer.
  'data-dragging:bg-bg-light-brand data-dragging:text-text-secondary data-dragging:ring-0 data-dragging:outline-1 data-dragging:outline-dashed data-dragging:outline-border-brand',
  // The copy (`bindDragPreview` keeps the item's computed colors inline): raised.
  'data-drag-preview:cursor-grabbing data-drag-preview:bg-bg-surface-2! data-drag-preview:shadow-lg',
);
export const transferListOptionTextClasses = 'min-w-0 flex-1 truncate';
// The check shows the picked item by shape too, not only by fill.
export const transferListIndicatorClasses = cn(
  menuItemIndicatorClasses,
  'text-icon-secondary opacity-0 group-aria-selected:opacity-100',
);
export const transferListActionsClasses = 'flex flex-col justify-center gap-8';
export const transferListMoveButtonClasses = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: true,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  // A move empties the selection while the button keeps focus: dim its icon, not the button, so
  // the focus ring stays visible on an idle button.
  'aria-disabled:cursor-not-allowed aria-disabled:before:hidden aria-disabled:[&_svg]:opacity-50',
);
