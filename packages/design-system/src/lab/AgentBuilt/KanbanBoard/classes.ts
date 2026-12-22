import { cardRecipe, cn, focusRingClasses, listPanelClasses } from '../../../recipes';

// Columns stretch to the tallest, so a card dragged below a short column's last card still lands in it.
export const boardClasses = 'flex items-stretch gap-16 overflow-x-auto';
export const instructionsClasses = 'sr-only';
export const columnClasses = cn(
  listPanelClasses,
  'relative flex w-280 min-h-120 shrink-0 flex-col gap-8 p-8 transition-colors',
  // The column a drag would drop into.
  'data-[drop-target]:border-border-strong-brand data-[drop-target]:bg-bg-light-primary',
);
export const columnTitleClasses = 'px-4 py-4 text-sm leading-20 font-medium text-text-primary';
export const cardClasses = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  focusRingClasses,
  // `h-auto` over the recipe's `h-full`: a lone card in a stretched column keeps its own height.
  'relative h-auto cursor-grab touch-none p-12 text-sm leading-20 text-text-primary select-none',
  // A card picked up with the keyboard: raised, with the brand border.
  'data-[moving]:border-border-strong-brand data-[moving]:shadow-md',
  // A dragged card stays as the slot it would drop into; its copy floats above.
  'data-[dragging]:border-dashed data-[dragging]:border-border-brand data-[dragging]:bg-bg-light-brand data-[dragging]:text-text-secondary data-[dragging]:shadow-none',
  // The copy under the pointer (`data-drag-preview`): raised, a little larger, grabbing.
  'data-[drag-preview]:scale-[1.02] data-[drag-preview]:cursor-grabbing data-[drag-preview]:shadow-lg',
);
