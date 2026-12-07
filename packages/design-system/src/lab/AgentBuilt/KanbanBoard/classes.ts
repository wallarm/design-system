import { cardRecipe, cn, focusRingClasses, listPanelClasses } from '../../../recipes';

export const boardClasses = 'flex items-start gap-16 overflow-x-auto';
export const instructionsClasses = 'sr-only';
// The drop line is the column's and the card's own `::after`: recipes clip, and a card's hover fill is its `::before`.
export const columnClasses = cn(
  listPanelClasses,
  'relative flex w-280 min-h-120 shrink-0 flex-col gap-8 p-8',
  'data-[drop=end]:after:absolute data-[drop=end]:after:inset-x-8 data-[drop=end]:after:bottom-4 data-[drop=end]:after:h-2 data-[drop=end]:after:rounded-full data-[drop=end]:after:bg-border-strong-primary',
);
export const columnTitleClasses = 'px-4 py-4 text-sm leading-20 font-medium text-text-primary';
export const cardClasses = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  focusRingClasses,
  'relative cursor-grab touch-none p-12 text-sm leading-20 text-text-primary select-none',
  'data-[dragging]:cursor-grabbing data-[dragging]:opacity-50',
  'data-[drop=before]:after:absolute data-[drop=before]:after:inset-x-0 data-[drop=before]:after:top-0 data-[drop=before]:after:h-2 data-[drop=before]:after:bg-border-strong-primary',
);
